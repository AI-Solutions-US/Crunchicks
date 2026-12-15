"""Bulk CSV import: permissions, validation, atomic replacement."""

from pathlib import Path

import pytest

from app.db.errors import DatabaseUnavailableError
from app.features.catalog_import.models import ImportFiles
from app.features.catalog_import.repository import D1CatalogImportRepository
from app.features.catalog_import.service import CatalogImportService
from scripts.d1.seed_phase1 import DEFAULT_DRAFT, build_seed, load_draft, seed_database
from tests.conftest import STAFF_PASSWORD

URL = "/api/v1/cms/catalog-imports"
TEMPLATES = Path(__file__).resolve().parents[2] / "frontend" / "public" / "templates"
RESTAURANTS = (
    "id,name,address,city,state,postal_code,pickup,delivery\n"
    "a,Store A,1 A St,Queens,NY,11101,yes,yes\n"
    "b,Store B,2 B St,Queens,NY,11102,yes,no\n"
)
MENU = (
    "category,product_id,product,variant,price,restaurants\n"
    "Wings,wings,Wings,6 pc,7.99,\n"
    "Wings,wings,Wings,12 pc,13.99,\n"
    "Wings,wings,Wings,12 pc,14.99,b\n"
    "Drinks,soda,Soda,,1.99,a\n"
)


@pytest.fixture()
def admin(d1, make_client):
    return _signed_in(d1, make_client, "admin")


def _signed_in(d1, make_client, role):
    email = f"{role}@example.com"
    d1.add_staff(email, role)
    client = make_client()
    body = {"email": email, "password": STAFF_PASSWORD}
    assert client.post("/api/v1/cms/session", json=body).status_code == 200
    return client


def send(client, *, dry_run=False, **body):
    response = client.post(URL, json={**body, "dryRun": dry_run})
    assert response.status_code == 200, response.text
    return response.json()


def errors(client, **body):
    result = send(client, **body)
    assert not result["valid"] and not result["applied"]
    return [(e["file"], e["row"], e["column"]) for e in result["errors"]]


def menu_items(client, restaurant_id):
    menu = client.get(f"/api/v1/restaurants/{restaurant_id}/menu").json()
    return {
        item["id"]: (item["fromPrice"] or {}).get("amount")
        for section in menu["sections"]
        for item in section["items"]
    }


def test_only_admins_can_import(d1, make_client) -> None:
    body = {"menuCsv": MENU, "dryRun": True}
    assert make_client().post(URL, json=body).status_code == 401
    assert _signed_in(d1, make_client, "editor").post(URL, json=body).status_code == 403


def test_check_writes_nothing_and_is_the_default(admin, d1) -> None:
    result = admin.post(
        URL, json={"restaurantsCsv": RESTAURANTS, "menuCsv": MENU}
    ).json()
    assert result["valid"] and not result["applied"]
    assert result["summary"]["restaurantsAdded"] == ["Store A", "Store B"]
    assert result["summary"]["prices"] == 5
    assert d1.rows("SELECT id FROM restaurants") == []
    assert d1.rows("SELECT id FROM catalog_releases") == []


def test_import_publishes_store_specific_prices(admin, d1) -> None:
    result = send(admin, restaurantsCsv=RESTAURANTS, menuCsv=MENU)
    assert result["applied"] and result["releaseId"] == "import-v1"

    assert menu_items(admin, "a") == {"wings": "7.99", "soda": "1.99"}
    assert menu_items(admin, "b") == {"wings": "7.99", "soda": None}
    product = admin.get("/api/v1/restaurants/b/menu/products/wings").json()
    assert [(v["name"], v["price"]["amount"]) for v in product["variants"]] == [
        ("6 pc", "7.99"),
        ("12 pc", "14.99"),
    ]
    assert product["variants"][0]["fulfillmentModes"] == ["pickup"]
    audit = d1.rows("SELECT resource_id FROM audit_events WHERE action LIKE 'catalog%'")
    assert audit == [{"resource_id": "import-v1"}]


def test_published_templates_are_valid(admin) -> None:
    files = {
        key: (TEMPLATES / name).read_text(encoding="utf-8")
        for key, name in (
            ("restaurantsCsv", "restaurants.csv"),
            ("menuCsv", "menu.csv"),
            ("modifiersCsv", "options.csv"),
        )
    }
    result = send(admin, **files)
    assert result["applied"] and not result["warnings"] and not result["errors"]

    product = admin.get(
        "/api/v1/restaurants/main-st/menu/products/example-sandwich"
    ).json()
    only, combo = product["variants"]
    assert [g["title"] for g in only["modifierGroups"]] == ["Choose a Sauce"]
    assert [g["title"] for g in combo["modifierGroups"]] == [
        "Choose a Sauce",
        "Choose a Side",
    ]
    check = admin.post(
        "/api/v1/restaurants/main-st/menu/products/example-sandwich/configuration-check",
        json={
            "variantId": combo["id"],
            "selections": [
                {"groupId": group["id"], "optionId": group["options"][1]["id"]}
                for group in combo["modifierGroups"]
            ],
        },
    ).json()
    assert check["valid"], check


def test_replacing_the_demo_catalog(admin, d1) -> None:
    d1.run(lambda db: seed_database(db, build_seed(load_draft(DEFAULT_DRAFT))))
    files = {"restaurantsCsv": RESTAURANTS, "menuCsv": MENU}
    kept = send(admin, dry_run=True, **files)
    assert kept["summary"]["restaurantsRemoved"] == []

    result = send(admin, **files, removeMissingRestaurants=True)
    assert len(result["summary"]["restaurantsRemoved"]) == 3
    listed = admin.get("/api/v1/restaurants").json()["items"]
    assert [item["id"] for item in listed] == ["a", "b"]
    statuses = {r["id"]: r["status"] for r in d1.rows("SELECT * FROM catalog_releases")}
    assert statuses == {"phase1-demo-v1": "retired", "import-v2": "published"}


def test_menu_only_import_keeps_current_options(admin, d1) -> None:
    d1.run(lambda db: seed_database(db, build_seed(load_draft(DEFAULT_DRAFT))))
    before = admin.get("/api/v1/restaurants/astoria/menu/products/loaded-fries").json()
    menu = (
        "category,product_id,product,variant,price\n"
        "Sides,loaded-fries,Loaded Fries,Combo,16.89\n"
    )
    result = send(admin, menuCsv=menu)
    assert "keep their current options" in result["warnings"][0]["message"]
    after = admin.get("/api/v1/restaurants/astoria/menu/products/loaded-fries").json()
    assert after["variants"][0]["price"]["amount"] == "16.89"
    assert (
        after["variants"][0]["modifierGroups"] == before["variants"][0]["modifierGroups"]
    )


def test_restaurants_only_import_updates_fulfillment_of_current_prices(admin) -> None:
    send(admin, restaurantsCsv=RESTAURANTS, menuCsv=MENU)
    send(admin, restaurantsCsv=RESTAURANTS.replace("yes,no", "no,yes"))
    product = admin.get("/api/v1/restaurants/b/menu/products/wings").json()
    assert product["variants"][0]["fulfillmentModes"] == ["delivery"]


def test_all_problems_are_reported_with_their_rows(admin) -> None:
    menu = (
        "category,product_id,product,variant,price,restaurants,available\n"
        'Wings,wings,"Wings, hot",6 pc,"5,99",,yes\n'
        "Wings,wings,Other name,6 pc,5.99,,yes\n"
        "\n"
        ",no-category,Thing,,free,,maybe\n"
        "Wings,Bad ID,Thing,,1.999,zzz,yes\n"
        "Wings,twice,Twice,,1.00,a,yes\n"
        "Wings,twice,Twice,,2.00,a,yes\n"
        "Wings,comma,Too, many,1.00,a,yes,x\n"
    )
    found = errors(admin, restaurantsCsv=RESTAURANTS, menuCsv=menu)
    assert found == [
        ("menu", 2, "price"),
        ("menu", 3, "product"),
        ("menu", 5, "category"),
        ("menu", 5, "price"),
        ("menu", 5, "available"),
        ("menu", 6, "product_id"),
        ("menu", 6, "price"),
        ("menu", 8, "price"),
        ("menu", 9, None),
    ]


def test_restaurant_and_option_problems(admin, d1) -> None:
    assert errors(
        admin,
        restaurantsCsv=RESTAURANTS + "a,Again,1 St,X,NY,1,yes,yes\n,,,,,,,\n",
    ) == [("restaurants", 4, "id")]
    options = (
        "product_id,variant,group,min,max,option\n"
        "nope,,Sauce,1,1,Ranch\n"
        "wings,9 pc,Sauce,1,1,Ranch\n"
        "wings,,Sauce,2,1,Ranch\n"
        "wings,,Sauce,2,1,Ranch\n"
    )
    found = errors(
        admin, restaurantsCsv=RESTAURANTS, menuCsv=MENU, modifiersCsv=options
    )
    assert found == [
        ("modifiers", 2, "product_id"),
        ("modifiers", 3, "variant"),
        ("modifiers", 4, "max"),
        ("modifiers", 5, "option"),
        ("modifiers", None, None),
    ]
    assert d1.rows("SELECT id FROM restaurants") == []


def test_file_level_problems(admin) -> None:
    assert errors(admin, menuCsv="product,price\nX,1\n")[0] == ("menu", 1, None)
    assert errors(admin, menuCsv='category,product,price\nA,"B,1\n')[0][0] == "menu"
    for body in (
        {},
        {"modifiersCsv": "x"},
        {"menuCsv": MENU, "removeMissingRestaurants": True},
    ):
        assert admin.post(URL, json=body).status_code == 422


def test_excel_exports_are_accepted(admin) -> None:
    menu = "﻿" + MENU.replace(",", ";").replace("\n", "\r\n")
    menu = menu.replace("product_id", "Product ID").replace("7.99", "$7.99")
    result = send(admin, restaurantsCsv=RESTAURANTS, menuCsv=menu)
    assert result["applied"]
    assert menu_items(admin, "a")["wings"] == "7.99"


def test_large_menu_is_written_in_few_statements(admin, d1) -> None:
    rows = "".join(
        f"Cat {i % 12},p-{i},Product {i},{'long text ' * 40},{i % 50}.50\n"
        for i in range(3000)
    )
    result = send(
        admin,
        restaurantsCsv=RESTAURANTS,
        menuCsv="category,product_id,product,description,price\n" + rows,
    )
    assert result["summary"]["prices"] == 6000
    assert d1.rows("SELECT COUNT(*) AS n FROM restaurant_menu_entries") == [{"n": 6000}]
    assert d1.rows("SELECT COUNT(*) AS n FROM catalog_products") == [{"n": 3000}]


def test_failed_write_leaves_the_current_menu_untouched(admin, d1) -> None:
    send(admin, restaurantsCsv=RESTAURANTS, menuCsv=MENU)

    async def scenario(database) -> None:
        real_batch = database.run_batch

        async def failing_batch(statements):
            from app.db.d1 import Statement

            await real_batch([*statements, Statement("INSERT INTO missing VALUES (1)")])

        database.run_batch = failing_batch
        service = CatalogImportService(D1CatalogImportRepository(database))
        with pytest.raises(DatabaseUnavailableError):
            await service.run(
                ImportFiles(restaurants=RESTAURANTS.splitlines()[0] + "\nc,C,1,Q,NY,1,,\n",
                            menu=MENU.replace(",a\n", ",c\n").replace(",b\n", ",c\n")),
                remove_missing_restaurants=True,
                dry_run=False,
                actor_id="x",
            )

    d1.run(scenario)
    assert menu_items(admin, "a") == {"wings": "7.99", "soda": "1.99"}
    assert len(d1.rows("SELECT id FROM restaurants")) == 2
