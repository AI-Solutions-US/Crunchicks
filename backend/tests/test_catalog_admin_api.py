"""Adding and editing single restaurants, products, and prices in the CMS."""

from dataclasses import replace
from decimal import Decimal
import json

import pytest

from app.features.catalog_admin.models import PriceChange
from app.features.catalog_admin.repository import D1CatalogAdminRepository
from tests.conftest import STAFF_PASSWORD

RESTAURANTS = (
    "id,name,address,city,state,postal_code,pickup,delivery,hours\n"
    "a,Store A,1 A St,Queens,NY,11101,yes,yes,10 AM - 10 PM\n"
    "b,Store B,2 B St,Queens,NY,11102,yes,no,\n"
)
MENU = (
    "category,product_id,product,variant,price,restaurants\n"
    "Wings,wings,Wings,6 pc,7.99,\n"
    "Wings,wings,Wings,12 pc,13.99,\n"
    "Drinks,soda,Soda,,1.99,a\n"
)
OPTIONS = (
    "product_id,variant,group,min,max,option,price_adjustment\n"
    "wings,,Sauce,1,1,Ranch,\n"
)


def _signed_in(d1, make_client, role):
    email = f"{role}@example.com"
    d1.add_staff(email, role)
    client = make_client()
    body = {"email": email, "password": STAFF_PASSWORD}
    assert client.post("/api/v1/cms/session", json=body).status_code == 200
    return client


@pytest.fixture()
def admin(d1, make_client):
    client = _signed_in(d1, make_client, "admin")
    imported = import_csv(client, restaurantsCsv=RESTAURANTS, menuCsv=MENU, modifiersCsv=OPTIONS)
    assert imported["applied"], imported
    return client


def import_csv(client, **files):
    response = client.post(
        "/api/v1/cms/catalog-imports", json={**files, "dryRun": False}
    )
    assert response.status_code == 200, response.text
    return response.json()


def catalog(client):
    response = client.get("/api/v1/cms/catalog")
    assert response.status_code == 200, response.text
    return response.json()


def product(client, product_id):
    return next(p for p in catalog(client)["products"] if p["productId"] == product_id)


def storefront(client, restaurant_id):
    menu = client.get(f"/api/v1/restaurants/{restaurant_id}/menu").json()
    return {
        item["id"]: (item["fromPrice"] or {}).get("amount")
        for section in menu["sections"]
        for item in section["items"]
    }


def add_product(client, **changes):
    body = {
        "releaseId": catalog(client)["releaseId"],
        "name": "Fries",
        "description": "Crispy",
        "categoryName": "Sides",
        "variants": [{"name": "Small", "price": "2.49"}, {"name": "Large", "price": "3.49"}],
        **changes,
    }
    return client.post("/api/v1/cms/products", json=body)


def error(response):
    return response.status_code, response.json()["error"]["code"]


def audit_actions(d1):
    return [row["action"] for row in d1.rows("SELECT action FROM audit_events")]


# --- Access ------------------------------------------------------------------


def test_only_admins_can_use_the_editor(admin, d1, make_client) -> None:
    editor = _signed_in(d1, make_client, "editor")
    anonymous = make_client()
    for method, path in [
        ("get", "/api/v1/cms/catalog"),
        ("get", "/api/v1/cms/restaurants"),
        ("get", "/api/v1/cms/restaurants/a"),
        ("get", "/api/v1/cms/restaurants/a/prices"),
        ("post", "/api/v1/cms/products"),
        ("put", "/api/v1/cms/products/wings"),
        ("put", "/api/v1/cms/products/wings/status"),
        ("put", "/api/v1/cms/products/wings/options"),
        ("post", "/api/v1/cms/restaurants"),
        ("put", "/api/v1/cms/restaurants/a"),
        ("put", "/api/v1/cms/restaurants/a/prices"),
    ]:
        kwargs = {} if method == "get" else {"json": {}}
        assert getattr(anonymous, method)(path, **kwargs).status_code == 401, path
        assert getattr(editor, method)(path, **kwargs).status_code == 403, path
    assert admin.get("/api/v1/cms/catalog").headers["cache-control"] == "no-store"


# --- Products ----------------------------------------------------------------


def test_admin_adds_a_product_in_a_new_category(admin, d1) -> None:
    response = add_product(admin)
    assert response.status_code == 201, response.text
    added = response.json()
    assert added["productId"] == "fries"
    assert added["categoryId"] == "sides"
    assert [v["variantId"] for v in added["variants"]] == ["fries-small", "fries-large"]
    assert {"id": "sides", "name": "Sides"} in catalog(admin)["categories"]
    # Sold at every restaurant on the menu, from the lowest price.
    assert storefront(admin, "a")["fries"] == "2.49"
    assert storefront(admin, "b")["fries"] == "2.49"
    assert "product.created" in audit_actions(d1)


def test_a_product_can_be_limited_to_some_restaurants(admin) -> None:
    assert add_product(admin, restaurantIds=["b"]).status_code == 201
    # Like any product a restaurant does not sell, it is listed without a price.
    assert storefront(admin, "a")["fries"] is None
    assert storefront(admin, "b")["fries"] == "2.49"
    assert error(add_product(admin, name="Cake", restaurantIds=["zzz"])) == (422, "invalid_edit")


def test_invalid_products_are_refused(admin) -> None:
    assert error(add_product(admin, name="Wings")) == (409, "product_exists")
    assert error(add_product(admin, name="!!!")) == (422, "invalid_edit")
    twice = [{"name": "Small", "price": "1.00"}, {"name": "small", "price": "2.00"}]
    assert error(add_product(admin, variants=twice)) == (422, "invalid_edit")
    for bad in ("2.5", "-1.00", "10000.01", "abc"):
        response = add_product(admin, variants=[{"name": "One", "price": bad}])
        assert response.status_code == 422, bad
    assert add_product(admin, variants=[]).status_code == 422


def test_admin_edits_a_product_and_adds_a_variant(admin, d1) -> None:
    wings = product(admin, "wings")
    body = {
        "releaseId": catalog(admin)["releaseId"],
        "updatedAt": wings["updatedAt"],
        "name": "Party Wings",
        "description": "Now with more sauce",
        "categoryName": "Wings",
        "variants": [
            {"variantId": "wings-6-pc", "name": "6 Piece"},
            {"name": "24 pc", "price": "25.99"},
        ],
    }
    response = admin.put("/api/v1/cms/products/wings", json=body)
    assert response.status_code == 200, response.text
    edited = response.json()
    assert edited["name"] == "Party Wings"
    # Renamed, untouched, and new variants; options are kept.
    assert [(v["variantId"], v["name"]) for v in edited["variants"]] == [
        ("wings-6-pc", "6 Piece"),
        ("wings-12-pc", "12 pc"),
        ("wings-24-pc", "24 pc"),
    ]
    assert edited["variants"][0]["optionGroups"] == ["Sauce"]
    detail = admin.get("/api/v1/restaurants/b/menu/products/wings").json()
    assert "25.99" in json.dumps(detail)
    summary = json.loads(
        d1.rows("SELECT summary_json FROM audit_events WHERE action = 'product.updated'")[0][
            "summary_json"
        ]
    )
    assert summary["name"] == {"from": "Wings", "to": "Party Wings"}
    assert "categoryId" not in summary

    # The same edit again is based on an old version.
    assert error(admin.put("/api/v1/cms/products/wings", json=body)) == (409, "edit_conflict")


def test_hidden_products_leave_the_storefront(admin, d1) -> None:
    wings = product(admin, "wings")
    body = {"releaseId": catalog(admin)["releaseId"], "updatedAt": wings["updatedAt"]}
    hidden = admin.put("/api/v1/cms/products/wings/status", json={**body, "status": "hidden"})
    assert hidden.status_code == 200, hidden.text
    assert "wings" not in storefront(admin, "a")
    assert product(admin, "wings")["status"] == "hidden"
    shown = admin.put(
        "/api/v1/cms/products/wings/status",
        json={**body, "updatedAt": hidden.json()["updatedAt"], "status": "active"},
    )
    assert shown.status_code == 200
    assert storefront(admin, "a")["wings"] == "7.99"
    assert audit_actions(d1).count("product.status_changed") == 2
    unknown = admin.put("/api/v1/cms/products/nope/status", json={**body, "status": "hidden"})
    assert error(unknown) == (404, "product_not_found")


def test_an_import_after_loading_makes_edits_conflict(admin) -> None:
    before = catalog(admin)
    wings = product(admin, "wings")
    assert import_csv(admin, menuCsv=MENU)["applied"]
    body = {
        "releaseId": before["releaseId"],
        "updatedAt": wings["updatedAt"],
        "status": "hidden",
    }
    response = admin.put("/api/v1/cms/products/wings/status", json=body)
    assert error(response) == (409, "edit_conflict")
    assert error(add_product(admin, releaseId=before["releaseId"])) == (409, "edit_conflict")
    # Nothing was changed on the new menu.
    assert storefront(admin, "a")["wings"] == "7.99"


# --- Prices ------------------------------------------------------------------


def test_admin_changes_prices_and_availability(admin, d1, make_client) -> None:
    sheet = admin.get("/api/v1/cms/restaurants/a/prices").json()
    rows = {row["variantId"]: row for row in sheet["items"]}
    assert rows["wings-6-pc"]["price"] == "7.99"
    assert rows["soda-regular"]["available"] is True
    body = {
        "releaseId": sheet["releaseId"],
        "prices": [
            {"variantId": "wings-6-pc", "price": "8.49", "available": True},
            {"variantId": "soda-regular", "price": "1.99", "available": False},
        ],
    }
    response = admin.put("/api/v1/cms/restaurants/a/prices", json=body)
    assert response.status_code == 200, response.text
    rows = {row["variantId"]: row for row in response.json()["items"]}
    assert rows["wings-6-pc"]["price"] == "8.49"
    assert rows["soda-regular"]["available"] is False
    assert storefront(admin, "a")["wings"] == "8.49"
    assert storefront(admin, "b")["wings"] == "7.99"

    # The order quote uses the new price.
    quote = make_client().post(
        "/api/v1/orders/quote",
        json={
            "restaurantId": "a",
            "items": [
                {
                    "productId": "wings",
                    "variantId": "wings-6-pc",
                    "quantity": 1,
                    "selections": [{"groupId": "sauce", "optionId": "sauce-ranch"}],
                }
            ],
        },
    ).json()
    assert quote["lines"][0]["unitPrice"] == "8.49"

    summary = json.loads(
        d1.rows("SELECT summary_json FROM audit_events WHERE action = 'prices.changed'")[0][
            "summary_json"
        ]
    )
    assert summary["prices"][0] == {
        "variantId": "wings-6-pc",
        "price": "8.49",
        "available": True,
        "previousPrice": "7.99",
        "previousAvailable": True,
    }


def test_prices_can_apply_to_every_restaurant(admin) -> None:
    sheet = admin.get("/api/v1/cms/restaurants/a/prices").json()
    body = {
        "releaseId": sheet["releaseId"],
        "applyToAllRestaurants": True,
        "prices": [{"variantId": "soda-regular", "price": "2.29", "available": True}],
    }
    assert admin.put("/api/v1/cms/restaurants/a/prices", json=body).status_code == 200
    # Store B did not sell soda before; now it does.
    assert storefront(admin, "a")["soda"] == "2.29"
    assert storefront(admin, "b")["soda"] == "2.29"


def test_invalid_price_changes_are_refused(admin) -> None:
    release_id = catalog(admin)["releaseId"]
    url = "/api/v1/cms/restaurants/a/prices"

    def put(prices, **changes):
        return admin.put(url, json={"releaseId": release_id, "prices": prices, **changes})

    assert error(put([{"variantId": "nope", "price": "1.00"}])) == (422, "invalid_edit")
    twice = [{"variantId": "wings-6-pc", "price": "1.00"}] * 2
    assert error(put(twice)) == (422, "invalid_edit")
    assert put([{"variantId": "wings-6-pc", "price": "1"}]).status_code == 422
    stale = put([{"variantId": "wings-6-pc", "price": "1.00"}], releaseId="old")
    assert error(stale) == (409, "edit_conflict")
    missing = admin.put(
        "/api/v1/cms/restaurants/zzz/prices",
        json={"releaseId": release_id, "prices": [{"variantId": "wings-6-pc", "price": "1.00"}]},
    )
    assert error(missing) == (404, "restaurant_not_found")


# --- Restaurants -------------------------------------------------------------

NEW_RESTAURANT = {
    "name": "Store C",
    "addressLine": "3 C St",
    "city": "Brooklyn",
    "state": "NY",
    "postalCode": "11201",
    "latitude": 40.69,
    "longitude": -73.99,
    "hoursText": "11 AM - 9 PM",
    "pickup": True,
    "delivery": False,
}


def test_admin_adds_a_restaurant_with_a_copied_menu(admin, d1) -> None:
    response = admin.post(
        "/api/v1/cms/restaurants", json={**NEW_RESTAURANT, "copyMenuFrom": "a"}
    )
    assert response.status_code == 201, response.text
    created = response.json()
    assert created["id"] == "store-c"
    assert created["hasMenu"] is True
    assert (created["pickup"], created["delivery"]) == (True, False)
    assert storefront(admin, "store-c") == storefront(admin, "a")
    public = admin.get("/api/v1/restaurants/store-c").json()
    assert public["orderAheadHours"] == "11 AM - 9 PM"
    assert public["fulfillment"] == ["pickup"]
    modes = d1.rows(
        "SELECT DISTINCT fulfillment_modes_json AS m FROM restaurant_menu_entries "
        "WHERE restaurant_id = 'store-c'"
    )
    assert modes == [{"m": '["pickup"]'}]
    assert "restaurant.created" in audit_actions(d1)

    assert error(admin.post("/api/v1/cms/restaurants", json=NEW_RESTAURANT)) == (
        409,
        "restaurant_exists",
    )


def test_a_new_restaurant_without_a_copy_starts_with_an_empty_menu(admin) -> None:
    response = admin.post("/api/v1/cms/restaurants", json={**NEW_RESTAURANT, "id": "c"})
    assert response.status_code == 201, response.text
    assert response.json()["hasMenu"] is True
    assert storefront(admin, "c") == {"wings": None, "soda": None}
    sheet = admin.get("/api/v1/cms/restaurants/c/prices").json()
    assert {row["price"] for row in sheet["items"]} == {None}
    body = {
        "releaseId": sheet["releaseId"],
        "prices": [{"variantId": "soda-regular", "price": "1.49", "available": True}],
    }
    assert admin.put("/api/v1/cms/restaurants/c/prices", json=body).status_code == 200
    assert storefront(admin, "c") == {"wings": None, "soda": "1.49"}


def test_invalid_restaurants_are_refused(admin) -> None:
    url = "/api/v1/cms/restaurants"
    assert admin.post(url, json={**NEW_RESTAURANT, "latitude": None}).status_code == 422
    assert admin.post(url, json={**NEW_RESTAURANT, "timezone": "Mars/Base"}).status_code == 422
    assert admin.post(url, json={**NEW_RESTAURANT, "id": "Bad ID"}).status_code == 422
    assert admin.post(url, json={**NEW_RESTAURANT, "status": "maybe"}).status_code == 422
    no_menu = admin.post(url, json={**NEW_RESTAURANT, "copyMenuFrom": "zzz"})
    assert error(no_menu) == (422, "invalid_edit")


def test_admin_edits_a_restaurant(admin, d1) -> None:
    current = admin.get("/api/v1/cms/restaurants/a").json()
    assert current["hoursText"] == "10 AM - 10 PM"
    body = {
        **{key: current[key] for key in NEW_RESTAURANT if key in current},
        "name": "Store A Renamed",
        "status": "closed",
        "delivery": False,
        "updatedAt": current["updatedAt"],
    }
    response = admin.put("/api/v1/cms/restaurants/a", json=body)
    assert response.status_code == 200, response.text
    public = admin.get("/api/v1/restaurants/a").json()
    assert (public["name"], public["status"], public["fulfillment"]) == (
        "Store A Renamed",
        "closed",
        ["pickup"],
    )
    modes = d1.rows(
        "SELECT DISTINCT fulfillment_modes_json AS m FROM restaurant_menu_entries "
        "WHERE restaurant_id = 'a'"
    )
    assert modes == [{"m": '["pickup"]'}]
    summary = json.loads(
        d1.rows("SELECT summary_json FROM audit_events WHERE action = 'restaurant.updated'")[0][
            "summary_json"
        ]
    )
    assert set(summary) == {"name", "status", "serviceModes"}

    assert error(admin.put("/api/v1/cms/restaurants/a", json=body)) == (409, "edit_conflict")
    assert error(admin.put("/api/v1/cms/restaurants/zzz", json=body)) == (
        404,
        "restaurant_not_found",
    )


def test_restaurant_list_shows_every_restaurant(admin) -> None:
    items = admin.get("/api/v1/cms/restaurants").json()["items"]
    assert [(item["id"], item["hasMenu"]) for item in items] == [("a", True), ("b", True)]


def test_editor_needs_a_published_menu(d1, make_client) -> None:
    client = _signed_in(d1, make_client, "admin")
    assert error(client.get("/api/v1/cms/catalog")) == (409, "catalog_unavailable")
    # A restaurant can still be added before any menu exists.
    response = client.post("/api/v1/cms/restaurants", json=NEW_RESTAURANT)
    assert response.status_code == 201, response.text
    assert response.json()["hasMenu"] is False


def test_a_stale_batch_writes_nothing(admin, d1) -> None:
    """The guard inside the batch, for a change that slips past the service check."""

    async def stale_update(database):
        repository = D1CatalogAdminRepository(database)
        release = await repository.active_release()
        wings = await repository.get_product(release.id, "wings")
        return await repository.update_product(
            release=release,
            product=replace(wings, name="Changed", updated_at="2099-01-01T00:00:00+00:00"),
            expected_updated_at="2000-01-01T00:00:00+00:00",
            new_categories=[*release.categories, {"id": "x", "name": "X", "displayOrder": 9}],
            prices=[PriceChange("wings", "wings-99", Decimal("1.00"), True)],
            restaurant_ids=["a"],
            action="product.updated",
            actor_id="someone",
            summary={},
        )

    before = d1.rows("SELECT COUNT(*) AS n FROM audit_events")[0]["n"]
    assert d1.run(stale_update) is False
    assert product(admin, "wings")["name"] == "Wings"
    assert {"id": "x", "name": "X"} not in catalog(admin)["categories"]
    assert d1.rows("SELECT * FROM restaurant_menu_entries WHERE variant_id = 'wings-99'") == []
    assert d1.rows("SELECT COUNT(*) AS n FROM audit_events")[0]["n"] == before


# --- Product options -----------------------------------------------------------

WINGS = ["wings-6-pc", "wings-12-pc"]


def save_options(client, groups, product_id="wings", **changes):
    body = {
        "releaseId": catalog(client)["releaseId"],
        "updatedAt": product(client, product_id)["updatedAt"],
        "groups": groups,
        **changes,
    }
    return client.put(f"/api/v1/cms/products/{product_id}/options", json=body)


def quote(client, selections, variant_id="wings-6-pc"):
    response = client.post(
        "/api/v1/orders/quote",
        json={
            "restaurantId": "a",
            "items": [
                {
                    "productId": "wings",
                    "variantId": variant_id,
                    "quantity": 1,
                    "selections": [
                        {"groupId": group, "optionId": option} for group, option in selections
                    ],
                }
            ],
        },
    )
    assert response.status_code == 200, response.text
    line = response.json()["lines"][0]
    return line["unitPrice"], [issue["code"] for issue in line["issues"]]


def sauce(*options, variant_ids=WINGS, **changes):
    """The imported Sauce group with `options` as (optionId, name, extra price)."""

    return {
        "groupId": "sauce",
        "title": "Sauce",
        "minSelect": 1,
        "maxSelect": 1,
        "variantIds": variant_ids,
        "options": [
            {"optionId": option_id, "name": name, "priceAdjustment": price}
            for option_id, name, price in options
        ],
        **changes,
    }


def test_the_editor_reads_imported_groups_once_for_all_variants(admin) -> None:
    groups = product(admin, "wings")["groups"]
    assert groups == [
        {
            "groupId": "sauce",
            "title": "Sauce",
            "minSelect": 1,
            "maxSelect": 1,
            "variantIds": WINGS,
            "listId": None,
            "options": [
                {
                    "optionId": "sauce-ranch",
                    "name": "Ranch",
                    "priceAdjustment": None,
                    "defaultSelected": False,
                }
            ],
        }
    ]
    assert product(admin, "soda")["groups"] == []


def test_admin_edits_options_and_customers_see_them(admin, d1) -> None:
    spice = {
        "title": "Spice Level",
        "minSelect": 1,
        "maxSelect": 1,
        "variantIds": ["wings-12-pc"],
        "options": [
            {"name": "Mild"},
            {"name": "Hot", "priceAdjustment": "0.50", "defaultSelected": True},
        ],
    }
    response = save_options(
        admin,
        [sauce(("sauce-ranch", "Ranch Dip", None), (None, "BBQ", "1.00")), spice],
    )
    assert response.status_code == 200, response.text
    groups = response.json()["groups"]
    assert [(g["groupId"], g["variantIds"]) for g in groups] == [
        ("sauce", WINGS),
        ("spice-level", ["wings-12-pc"]),
    ]
    assert [o["optionId"] for o in groups[0]["options"]] == ["sauce-ranch", "sauce-bbq"]
    assert groups[1]["options"][1] == {
        "optionId": "spice-level-hot",
        "name": "Hot",
        "priceAdjustment": "0.50",
        "defaultSelected": True,
    }

    # The storefront shows the group only on the variant that asks it.
    detail = admin.get("/api/v1/restaurants/a/menu/products/wings").json()
    titles = {v["id"]: [g["title"] for g in v["modifierGroups"]] for v in detail["variants"]}
    assert titles == {"wings-6-pc": ["Sauce"], "wings-12-pc": ["Sauce", "Spice Level"]}
    big = next(v for v in detail["variants"] if v["id"] == "wings-12-pc")
    assert big["modifierGroups"][1]["required"] is True
    assert big["modifierGroups"][0]["options"][0]["name"] == "Ranch Dip"

    # Extra prices are added, and the renamed choice keeps its ID.
    assert quote(admin, [("sauce", "sauce-ranch")]) == ("7.99", [])
    assert quote(admin, [("sauce", "sauce-bbq")]) == ("8.99", [])
    assert quote(
        admin, [("sauce", "sauce-bbq"), ("spice-level", "spice-level-hot")], "wings-12-pc"
    ) == ("15.49", [])
    # Required groups are required.
    assert quote(admin, [("sauce", "sauce-bbq")], "wings-12-pc")[1] == ["too_few_selections"]

    summary = json.loads(
        d1.rows(
            "SELECT summary_json FROM audit_events WHERE action = 'product.options_updated'"
        )[0]["summary_json"]
    )
    assert summary == {"added": ["Spice Level"], "removed": [], "changed": ["Sauce"]}


def test_removed_choices_and_groups_are_refused_in_the_bag(admin) -> None:
    assert save_options(admin, [sauce((None, "BBQ", None))]).status_code == 200
    assert quote(admin, [("sauce", "sauce-ranch")])[1] == ["unknown_option", "too_few_selections"]
    assert save_options(admin, []).status_code == 200
    assert quote(admin, [("sauce", "sauce-bbq")])[1] == ["unknown_group"]
    assert quote(admin, []) == ("7.99", [])
    assert product(admin, "wings")["groups"] == []


def test_saving_unchanged_options_keeps_the_stored_menu(admin, d1) -> None:
    def stored():
        return d1.rows(
            "SELECT variants_json FROM catalog_products WHERE product_id = 'wings'"
        )[0]["variants_json"]

    before = json.loads(stored())
    groups = product(admin, "wings")["groups"]
    assert save_options(admin, groups).status_code == 200
    after = json.loads(stored())
    for variant in before:
        # Imported groups all have displayOrder 0; a save numbers them.
        for group in variant["modifierGroups"]:
            group["displayOrder"] = 0
    for variant in after:
        for group in variant["modifierGroups"]:
            group["displayOrder"] = 0
    assert after == before


def test_option_edits_need_the_current_version(admin, d1) -> None:
    wings = product(admin, "wings")
    assert save_options(admin, [sauce((None, "BBQ", None))]).status_code == 200
    stale = admin.put(
        "/api/v1/cms/products/wings/options",
        json={
            "releaseId": catalog(admin)["releaseId"],
            "updatedAt": wings["updatedAt"],
            "groups": [],
        },
    )
    assert error(stale) == (409, "edit_conflict")

    before = catalog(admin)
    fresh = product(admin, "wings")
    assert import_csv(admin, menuCsv=MENU)["applied"]
    replaced = admin.put(
        "/api/v1/cms/products/wings/options",
        json={"releaseId": before["releaseId"], "updatedAt": fresh["updatedAt"], "groups": []},
    )
    assert error(replaced) == (409, "edit_conflict")
    assert audit_actions(d1).count("product.options_updated") == 1
    # Reloaded, the same save works on the new menu.
    assert save_options(admin, []).status_code == 200
    missing = admin.put(
        "/api/v1/cms/products/nope/options",
        json={"releaseId": catalog(admin)["releaseId"], "updatedAt": "x", "groups": []},
    )
    assert error(missing) == (404, "product_not_found")


@pytest.mark.parametrize(
    "group, message",
    [
        (sauce(("sauce-ranch", "Ranch", None), minSelect=2, maxSelect=2), "at least 2 choices"),
        (sauce(("sauce-ranch", "Ranch", None), minSelect=2, maxSelect=1), "max must be"),
        (
            sauce(("sauce-ranch", "Ranch", None), (None, "ranch", None)),
            "two choices are called",
        ),
        (sauce(("sauce-ranch", "Ranch", "0.00")), "extra price"),
        (sauce(("sauce-ranch", "Ranch", None), variant_ids=["soda-regular"]), "unknown variants"),
        (sauce(("nope", "Ranch", None)), "does not have"),
        ({**sauce(("sauce-ranch", "Ranch", None)), "groupId": "nope"}, "does not have"),
        (
            {
                **sauce(("sauce-ranch", "Ranch", None)),
                "options": [
                    {"optionId": "sauce-ranch", "name": "Ranch", "defaultSelected": True},
                    {"name": "BBQ", "defaultSelected": True},
                ],
            },
            "more preselected",
        ),
    ],
)
def test_option_rules(admin, group, message) -> None:
    response = save_options(admin, [group])
    assert error(response) == (422, "invalid_edit"), response.text
    assert message in response.json()["error"]["message"]


def test_a_variant_cannot_ask_the_same_question_twice(admin) -> None:
    again = {**sauce((None, "BBQ", None)), "groupId": None}
    response = save_options(admin, [sauce(("sauce-ranch", "Ranch", None)), again])
    assert error(response) == (422, "invalid_edit")
    assert "two groups called 'Sauce'" in response.json()["error"]["message"]
    # Different variants may each have their own Sauce group.
    split = save_options(
        admin,
        [
            sauce(("sauce-ranch", "Ranch", None), variant_ids=["wings-6-pc"]),
            {**sauce((None, "BBQ", None), variant_ids=["wings-12-pc"]), "groupId": None},
        ],
    )
    assert split.status_code == 200, split.text
    assert [(g["groupId"], g["variantIds"]) for g in split.json()["groups"]] == [
        ("sauce", ["wings-6-pc"]),
        ("sauce-2", ["wings-12-pc"]),
    ]


def test_product_detail_edits_keep_options(admin) -> None:
    assert save_options(admin, [sauce((None, "BBQ", "1.00"))]).status_code == 200
    wings = product(admin, "wings")
    body = {
        "releaseId": catalog(admin)["releaseId"],
        "updatedAt": wings["updatedAt"],
        "name": "Wings",
        "categoryName": "Wings",
        "variants": [{"variantId": v["variantId"], "name": v["name"]} for v in wings["variants"]],
    }
    assert admin.put("/api/v1/cms/products/wings", json=body).status_code == 200
    assert product(admin, "wings")["groups"][0]["options"][0]["name"] == "BBQ"
