"""Shared choice lists: one edit counts for every product that uses the list."""

import pytest

from tests.test_catalog_admin_api import (
    MENU,
    RESTAURANTS,
    _signed_in,
    audit_actions,
    catalog,
    error,
    import_csv,
    product,
)

URL = "/api/v1/cms/choice-lists"
OPTIONS = (
    "product_id,variant,group,min,max,option,price_adjustment\n"
    "wings,6 pc,Sauce,1,1,Ranch,\n"
    "wings,6 pc,Sauce,1,1,Hot,0.50\n"
    "wings,12 pc,Two Sauces,2,2,Ranch,\n"
    "wings,12 pc,Two Sauces,2,2,Hot,0.50\n"
    "soda,,Ice,0,1,No ice,\n"
)
SAUCES = [{"name": "Ranch"}, {"name": "Hot", "priceAdjustment": "0.50"}]


@pytest.fixture()
def admin(d1, make_client):
    client = _signed_in(d1, make_client, "admin")
    assert import_csv(
        client, restaurantsCsv=RESTAURANTS, menuCsv=MENU, modifiersCsv=OPTIONS
    )["applied"]
    return client


def create(client, **changes):
    return client.post(
        URL,
        json={
            "releaseId": catalog(client)["releaseId"],
            "name": "Sauces",
            "options": SAUCES,
            "useWhereSame": True,
            **changes,
        },
    )


def edit(client, item, names, **changes):
    known = {option["name"]: option for option in item["options"]}
    return client.put(
        f"{URL}/{item['id']}",
        json={
            "name": item["name"],
            "updatedAt": item["updatedAt"],
            "options": [known.get(name, {"name": name}) for name in names],
            **changes,
        },
    )


def asked(client, product_id="wings"):
    """What customers are asked, per size."""

    detail = client.get(f"/api/v1/restaurants/a/menu/products/{product_id}").json()
    return {
        variant["name"]: {
            group["title"]: {option["id"]: option["name"] for option in group["options"]}
            for group in variant["modifierGroups"]
        }
        for variant in detail["variants"]
    }


def check(client, variant, group, *options):
    return client.post(
        "/api/v1/restaurants/a/menu/products/wings/configuration-check",
        json={
            "variantId": variant,
            "selections": [{"groupId": group, "optionId": o, "quantity": 1} for o in options],
        },
    ).json()


def test_only_admins_can_use_shared_lists(admin, d1, make_client) -> None:
    editor = _signed_in(d1, make_client, "editor")
    for client, status in ((editor, 403), (make_client(), 401)):
        for method, path in (
            ("get", URL), ("post", URL), ("put", f"{URL}/a"), ("delete", f"{URL}/a?updatedAt=x"),
        ):
            assert client.request(method, path).status_code == status


def test_making_a_list_changes_nothing_for_customers(admin, d1) -> None:
    before = asked(admin)
    response = create(admin)
    assert response.status_code == 201, response.text
    assert {(use["productName"], use["title"]) for use in response.json()["uses"]} == {
        ("Wings", "Sauce"), ("Wings", "Two Sauces"),
    }
    assert asked(admin) == before
    assert [group["listId"] for group in product(admin, "wings")["groups"]] == ["sauces"] * 2
    assert product(admin, "soda")["groups"][0]["listId"] is None
    assert "choice_list.created" in audit_actions(d1)


def test_an_edit_counts_in_every_question(admin) -> None:
    item = create(admin).json()
    response = edit(admin, item, ["Hot", "Ranch", "Honey"])
    assert response.status_code == 200, response.text
    now = asked(admin)
    assert list(now["6 pc"]["Sauce"].values()) == ["Hot", "Ranch", "Honey"]
    assert list(now["12 pc"]["Two Sauces"].values()) == ["Hot", "Ranch", "Honey"]
    checked = check(admin, "wings-12-pc", "two-sauces", "two-sauces-honey", "two-sauces-hot")
    assert checked["valid"], checked


def test_a_renamed_choice_keeps_its_id(admin) -> None:
    item = create(admin).json()
    item["options"][0]["name"] = "Buttermilk Ranch"
    assert edit(admin, item, ["Buttermilk Ranch", "Hot"]).status_code == 200
    assert asked(admin)["6 pc"]["Sauce"]["sauce-ranch"] == "Buttermilk Ranch"


def test_the_server_rejects_too_few_choices_and_removed_ones(admin) -> None:
    item = create(admin).json()
    item = edit(admin, item, ["Ranch", "Hot", "Honey"]).json()
    assert edit(admin, item, ["Ranch", "Honey"]).status_code == 200
    assert not check(admin, "wings-12-pc", "two-sauces", "two-sauces-ranch")["valid"]
    gone = check(admin, "wings-6-pc", "sauce", "sauce-hot")
    assert [issue["code"] for issue in gone["issues"]][0] == "unknown_option"


def test_a_list_cannot_get_too_short_for_a_question(admin) -> None:
    response = edit(admin, create(admin).json(), ["Ranch"])
    assert error(response) == (422, "invalid_edit")
    assert "Two Sauces" in response.json()["error"]["message"]


@pytest.mark.parametrize(
    "options",
    [
        [],
        [{"name": "Ranch"}, {"name": "ranch"}],
        [{"name": "Ranch", "optionId": "nope"}],
        [{"name": "Ranch", "priceAdjustment": "free"}],
        [{"name": "Ranch", "priceAdjustment": "99999.00"}],
    ],
)
def test_bad_lists_are_refused(admin, options) -> None:
    assert create(admin, options=options).status_code == 422


def test_names_and_stale_edits_conflict(admin) -> None:
    item = create(admin).json()
    assert error(create(admin, name="sauces")) == (409, "choice_list_exists")
    assert error(create(admin, name="Other", releaseId="old")) == (409, "edit_conflict")
    assert edit(admin, item, ["Ranch", "Hot", "Honey"]).status_code == 200
    assert error(edit(admin, item, ["Ranch", "Hot"])) == (409, "edit_conflict")


def test_a_list_in_use_cannot_be_removed(admin) -> None:
    used = create(admin).json()
    path = f"{URL}/{used['id']}"
    assert error(admin.delete(path, params={"updatedAt": used["updatedAt"]})) == (
        409, "choice_list_in_use",
    )
    spare = create(admin, name="Spare", useWhereSame=False).json()
    response = admin.delete(f"{URL}/{spare['id']}", params={"updatedAt": spare["updatedAt"]})
    assert response.status_code == 204, response.text
    assert [item["id"] for item in admin.get(URL).json()["items"]] == ["sauces"]


def save_options(client, groups):
    current = product(client, "wings")
    return client.put(
        "/api/v1/cms/products/wings/options",
        json={
            "releaseId": catalog(client)["releaseId"],
            "updatedAt": current["updatedAt"],
            "groups": groups,
        },
    )


def test_the_options_editor_attaches_and_detaches_a_list(admin) -> None:
    item = create(admin, useWhereSame=False).json()
    new = {
        "title": "Dip", "minSelect": 1, "maxSelect": 1,
        "variantIds": ["wings-6-pc"], "listId": item["id"], "options": [],
    }
    saved = save_options(admin, [new])
    assert saved.status_code == 200, saved.text
    (group,) = saved.json()["groups"]
    assert [o["name"] for o in group["options"]] == ["Ranch", "Hot"]

    # Detached, it keeps the choices but no longer follows the list.
    assert save_options(admin, [{**group, "listId": None}]).status_code == 200
    assert edit(admin, item, ["Honey"]).status_code == 200
    assert list(asked(admin)["6 pc"]["Dip"].values()) == ["Ranch", "Hot"]
    assert error(save_options(admin, [{**new, "listId": "gone"}])) == (422, "invalid_edit")


def test_an_import_can_name_a_list(admin) -> None:
    create(admin)
    options = (
        "product_id,variant,group,min,max,option,price_adjustment,list\n"
        "wings,,Dip,1,2,,,sauces\n"
        "soda,,Ice,0,1,No ice,,\n"
    )
    assert import_csv(admin, menuCsv=MENU, modifiersCsv=options)["applied"]
    assert list(asked(admin)["12 pc"]["Dip"].values()) == ["Ranch", "Hot"]
    assert product(admin, "wings")["groups"][0]["listId"] == "sauces"


@pytest.mark.parametrize(
    "rows",
    [
        "wings,,Dip,1,1,,,Nope\n",
        "wings,,Dip,1,1,Ranch,,Sauces\n",
        "wings,,Dip,1,1,,,Sauces\nwings,,Dip,1,1,Extra,,\n",
        "wings,,Dip,1,1,Extra,,\nwings,,Dip,1,1,,,Sauces\n",
        "wings,,Dip,3,3,,,Sauces\n",
        "wings,,Dip,1,1,,,\n",
    ],
)
def test_an_import_with_a_wrong_list_is_refused(admin, rows) -> None:
    create(admin)
    header = "product_id,variant,group,min,max,option,price_adjustment,list\n"
    assert not import_csv(admin, menuCsv=MENU, modifiersCsv=header + rows)["applied"]


def test_importing_the_same_menu_again_keeps_the_lists(admin) -> None:
    create(admin)
    again = import_csv(admin, menuCsv=MENU, modifiersCsv=OPTIONS)
    assert again["applied"]
    assert any("shared list" in warning["message"] for warning in again["warnings"])
    assert [g["listId"] for g in product(admin, "wings")["groups"]] == ["sauces"] * 2
    # Without an options file, too.
    assert import_csv(admin, menuCsv=MENU)["applied"]
    assert [g["listId"] for g in product(admin, "wings")["groups"]] == ["sauces"] * 2


def test_a_restored_menu_has_the_current_choices(admin) -> None:
    item = create(admin).json()
    first = catalog(admin)["releaseId"]
    import_csv(admin, menuCsv=MENU, modifiersCsv="product_id,group,min,max,option\nsoda,Ice,0,1,No\n")
    assert edit(admin, item, ["Honey"]).status_code == 200  # nothing on this menu uses it
    current = catalog(admin)["releaseId"]
    assert admin.post(
        f"/api/v1/cms/menu-versions/{first}/restore", json={"currentReleaseId": current}
    ).status_code == 200
    assert list(asked(admin)["6 pc"]["Sauce"].values()) == ["Honey"]
