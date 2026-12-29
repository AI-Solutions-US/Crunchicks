"""The rewards settings and list: edited in the CMS, read by customers."""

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

CMS = "/api/v1/cms/rewards"
WINGS = {"productId": "wings", "variantId": "wings-6-pc", "points": 600, "published": True}


@pytest.fixture()
def admin(d1, make_client):
    client = _signed_in(d1, make_client, "admin")
    assert import_csv(client, restaurantsCsv=RESTAURANTS, menuCsv=MENU)["applied"]
    return client


def soda(client, **changes):
    variant = product(client, "soda")["variants"][0]["variantId"]
    return {
        "productId": "soda", "variantId": variant, "points": 300, "published": True, **changes,
    }


def add(client, body):
    response = client.post(CMS, json=body)
    assert response.status_code == 201, response.text
    return response.json()


def save_program(client, **changes):
    program = client.get(CMS).json()["program"]
    return client.put(f"{CMS}/program", json={**program, **changes})


def shown(client):
    response = client.get("/api/v1/rewards")
    assert response.status_code == 200, response.text
    return response.json()


def names(client):
    return [(item["productName"], item["points"]) for item in shown(client)["items"]]


def test_only_admins_can_use_the_rewards_section(admin, d1, make_client) -> None:
    editor = _signed_in(d1, make_client, "editor")
    for client, status in ((editor, 403), (make_client(), 401)):
        for method, path in (
            ("get", CMS), ("post", CMS), ("put", f"{CMS}/program"),
            ("put", f"{CMS}/order"), ("put", f"{CMS}/a"),
        ):
            assert client.request(method, path).status_code == status, path
    assert admin.get(CMS).headers["cache-control"] == "no-store"


def test_the_program_starts_off_with_the_starting_values(admin) -> None:
    program = admin.get(CMS).json()["program"]
    del program["updatedAt"]
    assert program == {
        "enabled": False,
        "pointsPerDollar": 10,
        "expiryDays": 180,
        "rewardsPerOrder": 1,
        "earningOrdersPerDay": 3,
    }


def test_every_setting_can_be_changed(admin, d1, make_client) -> None:
    values = {
        "enabled": True, "pointsPerDollar": 5, "expiryDays": 365,
        "rewardsPerOrder": 2, "earningOrdersPerDay": 4,
    }
    response = save_program(admin, **values)
    assert response.status_code == 200, response.text
    public = shown(make_client())
    assert {key: public[key] for key in values} == values
    assert "reward_program.updated" in audit_actions(d1)


@pytest.mark.parametrize(
    "wrong",
    [
        {"pointsPerDollar": 0}, {"pointsPerDollar": 101}, {"pointsPerDollar": 1.5},
        {"expiryDays": 29}, {"rewardsPerOrder": 0}, {"earningOrdersPerDay": 51},
    ],
)
def test_impossible_settings_are_refused(admin, wrong) -> None:
    assert save_program(admin, **wrong).status_code == 422


def test_a_stale_settings_page_does_not_overwrite(admin) -> None:
    old = admin.get(CMS).json()["program"]
    assert save_program(admin, pointsPerDollar=5).status_code == 200
    response = admin.put(f"{CMS}/program", json={**old, "pointsPerDollar": 20})
    assert error(response) == (409, "edit_conflict")


def test_customers_see_nothing_while_the_program_is_off(admin, make_client) -> None:
    add(admin, WINGS)
    assert shown(make_client())["items"] == []
    save_program(admin, enabled=True)
    assert names(make_client()) == [("Wings", 600)]


def test_customers_see_published_rewards_with_the_fewest_points_first(admin, d1) -> None:
    save_program(admin, enabled=True)
    add(admin, WINGS)
    add(admin, soda(admin))
    add(admin, {**WINGS, "variantId": "wings-12-pc", "points": 900, "published": False})
    items = shown(admin)["items"]
    assert [(item["productName"], item["variantName"]) for item in items] == [
        ("Soda", None), ("Wings", "6 pc"),
    ]
    assert "reward.created" in audit_actions(d1)


def test_a_reward_follows_the_menu(admin) -> None:
    save_program(admin, enabled=True)
    add(admin, WINGS)
    wings = product(admin, "wings")
    body = {
        "releaseId": catalog(admin)["releaseId"], "updatedAt": wings["updatedAt"],
        "status": "hidden",
    }
    assert admin.put("/api/v1/cms/products/wings/status", json=body).status_code == 200
    assert names(admin) == []
    # An import without the product keeps the reward, and the admin can still hide it.
    without = "\n".join(line for line in MENU.splitlines() if "wings" not in line)
    assert import_csv(admin, menuCsv=without + "\n")["applied"]
    assert names(admin) == []
    reward = admin.get(CMS).json()["items"][0]
    response = admin.put(f"{CMS}/{reward['id']}", json={**reward, "published": False})
    assert response.status_code == 200, response.text
    assert import_csv(admin, menuCsv=MENU)["applied"]
    assert names(admin) == []


def test_a_reward_needs_a_product_and_size_on_the_menu(admin) -> None:
    for wrong in ({"productId": "pizza"}, {"variantId": "wings-99-pc"}):
        assert error(admin.post(CMS, json={**WINGS, **wrong})) == (422, "invalid_edit")
    assert admin.post(CMS, json={**WINGS, "points": 0}).status_code == 422


def test_an_item_is_a_reward_only_once(admin) -> None:
    add(admin, WINGS)
    assert error(admin.post(CMS, json={**WINGS, "points": 100})) == (409, "reward_exists")
    other = add(admin, soda(admin))
    response = admin.put(f"{CMS}/{other['id']}", json={**WINGS, "updatedAt": other["updatedAt"]})
    assert error(response) == (409, "reward_exists")


def test_editing_a_reward(admin, d1) -> None:
    reward = add(admin, WINGS)
    path = f"{CMS}/{reward['id']}"
    response = admin.put(path, json={**reward, "points": 700})
    assert response.status_code == 200, response.text
    assert admin.get(CMS).json()["items"][0]["points"] == 700
    assert "reward.updated" in audit_actions(d1)
    assert error(admin.put(path, json={**reward, "points": 800})) == (409, "edit_conflict")
    gone = admin.put(f"{CMS}/nope", json={**reward, "points": 800})
    assert error(gone) == (404, "reward_not_found")


def test_rewards_with_the_same_points_can_be_reordered(admin, d1) -> None:
    save_program(admin, enabled=True)
    first = add(admin, {**WINGS, "points": 300})
    second = add(admin, soda(admin))
    assert names(admin) == [("Wings", 300), ("Soda", 300)]
    order = [second["id"], first["id"]]
    assert admin.put(f"{CMS}/order", json={"ids": order}).status_code == 204
    assert names(admin) == [("Soda", 300), ("Wings", 300)]
    assert "reward.reordered" in audit_actions(d1)
    # Someone else added a reward meanwhile, or the list is wrong.
    for ids in ([first["id"]], [first["id"], "nope"]):
        assert error(admin.put(f"{CMS}/order", json={"ids": ids})) == (409, "edit_conflict")
    twice = admin.put(f"{CMS}/order", json={"ids": [first["id"]] * 2})
    assert error(twice) == (422, "invalid_edit")


def test_the_cms_gets_the_lowest_menu_price(admin) -> None:
    prices = {p["variantId"]: p["amount"] for p in admin.get(CMS).json()["prices"]}
    assert prices["wings-6-pc"] == "7.99"
    assert prices["wings-12-pc"] == "13.99"
