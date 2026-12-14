"""Phase 1 API behavior against a real (local) D1 schema and demo seed."""

import asyncio
from pathlib import Path

from fastapi.testclient import TestClient
import pytest

from app.core.config import Settings
from app.db.d1 import D1Database
from app.main import create_app
from scripts.d1.seed_phase1 import DEFAULT_DRAFT, build_seed, load_draft, seed_database


@pytest.fixture(scope="module")
def seeded_path(tmp_path_factory: pytest.TempPathFactory) -> Path:
    path = tmp_path_factory.mktemp("d1") / "phase1.sqlite"

    async def run() -> None:
        database = D1Database.local(path)
        await database.connect()
        try:
            await seed_database(database, build_seed(load_draft(DEFAULT_DRAFT)))
            # A restaurant without a catalog pointer exercises the empty menu.
            await database.execute(
                "INSERT INTO restaurants (id, name, status, address_line, city, "
                "state, postal_code, country, timezone, service_modes_json, "
                "created_at, updated_at) VALUES ('no-menu', 'Zeta No Menu', "
                "'closed', '1 Test St', 'Queens', 'NY', '11101', 'US', "
                "'America/New_York', '[\"pickup\"]', '2026-12-12T00:00:00+00:00', '2026-12-12T00:00:00+00:00')"
            )
        finally:
            await database.close()

    asyncio.run(run())
    return path


@pytest.fixture()
def client(seeded_path: Path):
    settings = Settings(_env_file=None, d1_mode="local", d1_local_path=seeded_path)
    with TestClient(create_app(settings=settings)) as test_client:
        yield test_client


def test_ready_uses_d1(client: TestClient) -> None:
    assert client.get("/ready").json() == {"status": "ready"}


def test_list_restaurants_orders_by_name(client: TestClient) -> None:
    body = client.get("/api/v1/restaurants").json()
    assert [item["id"] for item in body["items"]] == [
        "7th-ave",
        "astoria",
        "w-40th",
        "no-menu",
    ]
    assert body["total"] == 4
    first = body["items"][0]
    assert first["addressLine"] == "358 7th Ave"
    assert first["postalCode"] == "10001"
    assert first["orderAheadHours"] == "10:30 AM - 11:00 PM EST"
    assert first["fulfillment"] == ["pickup", "delivery"]
    assert first["latitude"] == pytest.approx(40.7506)


def test_search_matches_address_fields_case_insensitively(client: TestClient) -> None:
    assert [
        item["id"]
        for item in client.get("/api/v1/restaurants?query=astoria").json()["items"]
    ] == ["astoria"]
    assert [
        item["id"]
        for item in client.get("/api/v1/restaurants?query=10018").json()["items"]
    ] == ["w-40th"]
    # LIKE wildcards in user input are literal, not patterns.
    assert client.get("/api/v1/restaurants?query=%25").json()["total"] == 0


def test_mode_filter_and_limit(client: TestClient) -> None:
    delivery = client.get("/api/v1/restaurants?mode=delivery").json()
    assert "no-menu" not in [item["id"] for item in delivery["items"]]
    assert delivery["total"] == 3

    limited = client.get("/api/v1/restaurants?limit=2").json()
    assert len(limited["items"]) == 2
    assert limited["total"] == 4


def test_coordinates_sort_by_distance(client: TestClient) -> None:
    body = client.get(
        "/api/v1/restaurants?latitude=40.7644&longitude=-73.9293&limit=3"
    ).json()
    assert body["items"][0]["id"] == "astoria"
    assert body["items"][0]["distanceMiles"] == 0


def test_get_restaurant_and_not_found(client: TestClient) -> None:
    assert client.get("/api/v1/restaurants/w-40th").json()["name"] == (
        "Crunchicks W 40th St"
    )
    missing = client.get("/api/v1/restaurants/nope")
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "restaurant_not_found"


def test_menu_returns_seeded_release(client: TestClient) -> None:
    body = client.get("/api/v1/restaurants/7th-ave/menu").json()

    assert body["releaseId"] == "phase1-demo-v1"
    assert body["version"] == 1
    assert len(body["categories"]) == 9
    items = [item for section in body["sections"] for item in section["items"]]
    assert len(items) == 40
    loaded_fries = next(item for item in items if item["id"] == "loaded-fries")
    assert loaded_fries["fromPrice"] == {"amount": "10.89", "currency": "USD"}
    assert loaded_fries["available"] is True


def test_menu_for_restaurant_without_catalog_is_empty(client: TestClient) -> None:
    body = client.get("/api/v1/restaurants/no-menu/menu").json()
    assert body["releaseId"] is None
    assert body["sections"] == []


def test_menu_for_unknown_restaurant_is_404(client: TestClient) -> None:
    response = client.get("/api/v1/restaurants/nope/menu")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "restaurant_not_found"


def test_product_detail_has_variants_prices_and_modifiers(client: TestClient) -> None:
    body = client.get(
        "/api/v1/restaurants/astoria/menu/products/loaded-fries"
    ).json()

    assert body["product"]["name"] == "Loaded Fries"
    variant = next(v for v in body["variants"] if v["id"] == "loaded-fries-combo")
    assert variant["price"] == {"amount": "10.89", "currency": "USD"}
    assert variant["available"] is True
    assert variant["fulfillmentModes"] == ["pickup", "delivery"]
    sauce = next(g for g in variant["modifierGroups"] if g["title"] == "Dipping Sauce")
    assert sauce["required"] is True
    assert (sauce["minSelect"], sauce["maxSelect"]) == (2, 2)
    assert len(sauce["options"]) == 14


def test_unknown_product_is_404(client: TestClient) -> None:
    response = client.get("/api/v1/restaurants/astoria/menu/products/nope")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "menu_product_not_found"


def test_unmigrated_database_returns_503_not_mock_data(tmp_path: Path) -> None:
    settings = Settings(
        _env_file=None, d1_mode="local", d1_local_path=tmp_path / "empty.sqlite"
    )
    with TestClient(create_app(settings=settings)) as client:
        response = client.get("/api/v1/restaurants")
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "service_unavailable"


CHECK = "/api/v1/restaurants/{store}/menu/products/{product}/configuration-check"


def _check(client: TestClient, payload: dict, store="astoria", product="loaded-fries"):
    return client.post(CHECK.format(store=store, product=product), json=payload)


def _loaded_fries_groups(client: TestClient) -> dict:
    detail = client.get("/api/v1/restaurants/astoria/menu/products/loaded-fries").json()
    variant = next(v for v in detail["variants"] if v["id"] == "loaded-fries-combo")
    return {group["title"]: group for group in variant["modifierGroups"]}


def _valid_selections(groups: dict) -> list[dict]:
    selections = []
    for group in groups.values():
        for option in group["options"][: group["minSelect"]]:
            selections.append({"groupId": group["id"], "optionId": option["id"]})
    return selections


def test_configuration_check_accepts_valid_configuration(client: TestClient) -> None:
    groups = _loaded_fries_groups(client)
    response = _check(
        client,
        {
            "variantId": "loaded-fries-combo",
            "fulfillmentMode": "pickup",
            "selections": _valid_selections(groups),
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["valid"] is True, body["issues"]
    assert body["releaseId"] == "phase1-demo-v1"


def test_configuration_check_reports_selection_issues(client: TestClient) -> None:
    groups = _loaded_fries_groups(client)
    sauce = groups["Dipping Sauce"]
    body = _check(
        client,
        {
            "variantId": "loaded-fries-combo",
            "selections": [
                {"groupId": sauce["id"], "optionId": sauce["options"][0]["id"]},
                {"groupId": sauce["id"], "optionId": sauce["options"][0]["id"]},
                {"groupId": sauce["id"], "optionId": "not-a-sauce"},
                {"groupId": "not-a-group", "optionId": "x"},
                {"groupId": sauce["id"], "optionId": sauce["options"][1]["id"], "quantity": 2},
            ],
        },
    ).json()

    codes = {issue["code"] for issue in body["issues"]}
    assert body["valid"] is False
    assert {
        "duplicate_option",
        "unknown_option",
        "unknown_group",
        "option_quantity_out_of_range",
        "too_many_selections",
    } <= codes


def test_configuration_check_requires_minimum_selections(client: TestClient) -> None:
    body = _check(client, {"variantId": "loaded-fries-combo"}).json()
    assert body["valid"] is False
    assert all(issue["code"] == "too_few_selections" for issue in body["issues"])
    assert body["issues"]


def test_configuration_check_rejects_foreign_or_unavailable_variant(
    client: TestClient, seeded_path: Path
) -> None:
    body = _check(client, {"variantId": "classic-tender-3-pc-combo"}).json()
    assert [issue["code"] for issue in body["issues"]] == ["variant_not_found"]

    import sqlite3

    connection = sqlite3.connect(seeded_path)
    connection.execute(
        "UPDATE restaurant_menu_entries SET availability_json = '{\"available\": false}' "
        "WHERE restaurant_id = 'w-40th' AND variant_id = 'classic-tender-3-pc-combo'"
    )
    connection.commit()
    connection.close()
    body = _check(
        client,
        {"variantId": "classic-tender-3-pc-combo"},
        store="w-40th",
        product="classic-tender",
    ).json()
    assert [issue["code"] for issue in body["issues"]] == ["variant_unavailable"]


def test_configuration_check_not_found_and_malformed(client: TestClient) -> None:
    missing = _check(client, {"variantId": "x"}, product="nope")
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "menu_product_not_found"

    malformed = _check(client, {"variantId": "", "fulfillmentMode": "drone"})
    assert malformed.status_code == 422
    assert malformed.json()["error"]["code"] == "validation_error"
