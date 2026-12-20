"""Quotes, pickup times, order placement, tracking, and the staff order list."""

from datetime import datetime, timezone
import json
import uuid
from zoneinfo import ZoneInfo

import pytest

from app.features.orders import service as order_service
from app.features.orders.models import OpeningHours
from app.features.orders.schedule import pickup_times
from tests.conftest import STAFF_PASSWORD

NEW_YORK = ZoneInfo("America/New_York")
# Tuesday 12:05 in New York.
NOON = datetime(2026, 12, 15, 17, 5, tzinfo=timezone.utc)
RESTAURANTS = (
    "id,name,address,city,state,postal_code,pickup,delivery\n"
    "a,Store A,1 A St,Queens,NY,11101,yes,yes\n"
    "b,Store B,2 B St,Queens,NY,11102,no,yes\n"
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
    "wings,,Sauce,1,1,Hot Honey,0.50\n"
)
SETTINGS = {
    "acceptsOrders": True,
    "taxRatePercent": "8.875",
    "prepMinutes": 20,
    "hours": [{"day": day, "open": "10:30", "close": "23:00"} for day in range(7)],
}


@pytest.fixture(autouse=True)
def noon(monkeypatch):
    set_time(monkeypatch, NOON)


def set_time(monkeypatch, moment):
    monkeypatch.setattr(order_service, "_now", lambda: moment)


@pytest.fixture()
def staff(d1, make_client):
    """An admin, with store "a" taking orders."""

    d1.add_staff("admin@example.com", "admin")
    client = make_client(ordering_enabled=True)
    body = {"email": "admin@example.com", "password": STAFF_PASSWORD}
    assert client.post("/api/v1/cms/session", json=body).status_code == 200
    files = {"restaurantsCsv": RESTAURANTS, "menuCsv": MENU, "modifiersCsv": OPTIONS}
    result = client.post(
        "/api/v1/cms/catalog-imports", json={**files, "dryRun": False}
    ).json()
    assert result["applied"], result
    assert save_settings(client).status_code == 200
    return client


@pytest.fixture()
def guest(staff, make_client):
    return make_client(ordering_enabled=True)


def save_settings(client, restaurant="a", **changes):
    return client.put(
        f"/api/v1/cms/restaurants/{restaurant}/ordering", json={**SETTINGS, **changes}
    )


def line(product="wings", variant="wings-12-pc", quantity=2, option="sauce-hot-honey"):
    selections = [{"groupId": "sauce", "optionId": option}] if option else []
    return {
        "productId": product,
        "variantId": variant,
        "quantity": quantity,
        "selections": selections,
    }


SODA = line("soda", "soda-regular", 1, None)


def quote(client, *items, restaurant="a"):
    response = client.post(
        "/api/v1/orders/quote",
        json={"restaurantId": restaurant, "items": list(items) or [line(), SODA]},
    )
    assert response.status_code == 200, response.text
    return response.json()


def place(client, *items, **changes):
    body = {
        "restaurantId": "a",
        "items": list(items) or [line(), SODA],
        "idempotencyKey": str(uuid.uuid4()),
        "contactName": "Sam Lee",
        "contactPhone": "212-555-0123",
        "pickupAt": None,
        "expectedTotal": "33.72",
        **changes,
    }
    return client.post("/api/v1/orders", json=body)


def error(response):
    return response.status_code, response.json()["error"]["code"]


def test_quote_prices_options_and_tax_on_the_server(guest) -> None:
    result = quote(guest)
    assert result["valid"]
    wings, soda = result["lines"]
    assert (wings["variantName"], wings["options"]) == ("12 pc", ["Hot Honey"])
    assert (wings["unitPrice"], wings["lineTotal"]) == ("14.49", "28.98")
    assert (soda["variantName"], soda["lineTotal"]) == (None, "1.99")
    # 30.97 * 8.875% = 2.7485...
    assert (result["subtotal"], result["tax"], result["total"]) == (
        "30.97",
        "2.75",
        "33.72",
    )
    ordering = result["ordering"]
    assert ordering["state"] == "open"
    assert ordering["asapAt"] == "2026-12-15T12:25:00-05:00"
    assert ordering["slots"][0] == "2026-12-15T12:30:00-05:00"
    assert ordering["slots"][-1] == "2026-12-15T23:00:00-05:00"


def test_quote_reports_each_unavailable_line(guest) -> None:
    result = quote(
        guest,
        line(option=None),
        line("gone", "gone-regular", 1, None),
        line(variant="wings-99-pc"),
        SODA,
    )
    assert not result["valid"]
    assert [[i["code"] for i in item["issues"]] for item in result["lines"]] == [
        ["too_few_selections"],
        ["product_not_found"],
        ["variant_not_found"],
        [],
    ]
    assert result["subtotal"] == "1.99"
    assert error(place(guest, line("gone", "x", 1, None))) == (409, "bag_invalid")


def test_quote_without_settings_has_no_total(guest, staff) -> None:
    result = quote(guest, line(), restaurant="b")
    assert (result["tax"], result["total"]) == (None, None)
    assert result["ordering"]["state"] == "unavailable"
    save_settings(staff, "b")
    result = quote(guest, line(), restaurant="b")
    assert result["ordering"]["state"] == "unavailable"  # delivery only
    assert result["lines"][0]["issues"][0]["code"] == "fulfillment_mode_unavailable"
    unknown = guest.post(
        "/api/v1/orders/quote", json={"restaurantId": "zzz", "items": [line()]}
    )
    assert error(unknown) == (404, "restaurant_not_found")


def test_guest_places_and_tracks_an_order(guest, staff, d1) -> None:
    response = place(guest, includeUtensils=True)
    assert response.status_code == 201, response.text
    order = response.json()
    assert len(order["id"]) >= 20 and len(order["number"]) == 5
    assert (order["status"], order["total"]) == ("received", "33.72")
    assert order["restaurantAddress"] == "1 A St, Queens, NY 11101"
    assert order["readyAt"] == "2026-12-15T12:25:00-05:00"

    tracked = guest.get(f"/api/v1/orders/{order['id']}")
    assert [event["status"] for event in tracked.json()["events"]] == ["received"]
    assert "Sam Lee" not in tracked.text and "5550123" not in tracked.text
    assert error(guest.get("/api/v1/orders/unknown")) == (404, "order_not_found")

    # A later import changes neither the order nor its prices.
    files = {"menuCsv": MENU.replace("13.99", "99.99"), "dryRun": False}
    assert staff.post("/api/v1/cms/catalog-imports", json=files).json()["applied"]
    assert guest.get(f"/api/v1/orders/{order['id']}").json()["total"] == "33.72"


def test_a_repeated_request_creates_one_order(guest, d1) -> None:
    key = str(uuid.uuid4())
    first, second = (place(guest, idempotencyKey=key) for _ in range(2))
    assert first.json()["id"] == second.json()["id"]
    assert d1.rows("SELECT COUNT(*) AS n FROM orders") == [{"n": 1}]
    assert d1.rows("SELECT COUNT(*) AS n FROM order_events") == [{"n": 1}]


def test_order_is_refused_when_the_total_changed(guest, staff, d1) -> None:
    assert error(place(guest, expectedTotal="1.00")) == (409, "total_changed")
    save_settings(staff, taxRatePercent="9")
    assert error(place(guest)) == (409, "total_changed")
    assert d1.rows("SELECT id FROM orders") == []


def test_scheduled_pickup_must_be_an_offered_time(guest) -> None:
    order = place(guest, pickupAt="2026-12-15T18:00:00Z").json()
    assert order["readyAt"] == "2026-12-15T13:00:00-05:00" and not order["isAsap"]
    for moment in ("2026-12-15T17:15:00Z", "2026-12-15T18:01:00Z", "2026-12-16T18:00:00Z"):
        assert error(place(guest, pickupAt=moment)) == (409, "pickup_time_unavailable")


def test_orders_need_an_open_restaurant(guest, staff, make_client, monkeypatch) -> None:
    set_time(monkeypatch, datetime(2026, 12, 15, 14, 0, tzinfo=timezone.utc))  # 09:00
    early = quote(guest)["ordering"]
    assert early["state"] == "open" and early["asapAt"] is None
    assert early["slots"][0] == "2026-12-15T11:00:00-05:00"
    assert error(place(guest)) == (409, "pickup_time_unavailable")

    set_time(monkeypatch, datetime(2026, 12, 16, 4, 30, tzinfo=timezone.utc))  # 23:30
    assert quote(guest)["ordering"]["state"] == "closed"
    assert error(place(guest)) == (409, "pickup_time_unavailable")

    set_time(monkeypatch, NOON)
    save_settings(staff, acceptsOrders=False)
    assert error(place(guest)) == (409, "ordering_unavailable")
    save_settings(staff)
    switched_off = make_client()
    result = quote(switched_off)
    assert result["ordering"]["state"] == "coming_soon" and result["total"] == "33.72"
    assert error(place(switched_off)) == (409, "ordering_unavailable")


@pytest.mark.parametrize(
    "changes",
    [
        {"contactPhone": "123"},
        {"contactName": " "},
        {"items": []},
        {"items": [line(quantity=0)]},
        {"items": [line(quantity=100)]},
        {"idempotencyKey": "short"},
        {"pickupAt": "2026-12-15T13:00:00"},
    ],
)
def test_invalid_orders(guest, changes) -> None:
    assert place(guest, **changes).status_code == 422


def test_orders_are_throttled_and_same_site(guest, monkeypatch) -> None:
    monkeypatch.setattr(order_service, "MAX_ORDERS_PER_IP", 2)
    assert [place(guest).status_code for _ in range(3)] == [201, 201, 429]
    headers = {"Sec-Fetch-Site": "cross-site"}
    assert guest.post("/api/v1/orders", json={}, headers=headers).status_code == 403


def test_customers_see_only_their_own_orders(guest, make_client) -> None:
    def register(email):
        client = make_client(ordering_enabled=True)
        body = {
            "email": email,
            "password": "chicken-dinner",
            "firstName": "A",
            "lastName": "B",
        }
        assert client.post("/api/v1/account", json=body).status_code == 201
        return client

    sam, alex = register("sam@example.com"), register("alex@example.com")
    order = place(sam).json()
    place(guest)
    mine = sam.get("/api/v1/account/orders").json()
    assert [item["id"] for item in mine["items"]] == [order["id"]]
    assert mine["nextBefore"] is None
    older = {"before": int(NOON.timestamp())}
    assert sam.get("/api/v1/account/orders", params=older).json()["items"] == []
    assert sam.get("/api/v1/account/orders", params={"before": 2**60}).status_code == 422
    assert alex.get("/api/v1/account/orders").json()["items"] == []
    assert guest.get("/api/v1/account/orders").status_code == 401


def test_staff_move_an_order_through_its_statuses(guest, staff, d1) -> None:
    order = place(guest).json()
    url = "/api/v1/cms/restaurants/a/orders"
    listed = staff.get(url).json()["items"]
    assert listed[0]["contactPhone"] == "+12125550123"
    assert listed[0]["nextStatuses"] == ["preparing", "cancelled"]

    def move(current, new):
        return staff.put(
            f"/api/v1/cms/orders/{order['id']}/status",
            json={"current": current, "status": new},
        )

    assert error(move("received", "completed")) == (409, "invalid_status_change")
    assert move("received", "preparing").json()["status"] == "preparing"
    # A second click, or a second screen, does not add another event.
    assert move("received", "preparing").status_code == 200
    assert error(move("received", "cancelled")) == (409, "invalid_status_change")
    assert move("preparing", "ready").status_code == 200
    assert move("ready", "completed").json()["nextStatuses"] == []

    assert staff.get(url).json()["items"] == []
    assert len(staff.get(url, params={"active": False}).json()["items"]) == 1
    events = guest.get(f"/api/v1/orders/{order['id']}").json()["events"]
    assert [event["status"] for event in events] == [
        "received",
        "preparing",
        "ready",
        "completed",
    ]
    actors = d1.rows("SELECT actor_type FROM order_events ORDER BY rowid")
    assert [row["actor_type"] for row in actors] == ["customer", *["staff"] * 3]


def test_staff_endpoints_need_the_right_role(guest, staff, d1, make_client) -> None:
    order = place(guest).json()
    paths = ("/restaurants/a/orders", "/restaurants/a/ordering")
    for path in paths:
        assert guest.get(f"/api/v1/cms{path}").status_code == 401
    status_url = f"/api/v1/cms/orders/{order['id']}/status"
    change = {"current": "received", "status": "preparing"}
    assert guest.put(status_url, json=change).status_code == 401
    assert save_settings(guest).status_code == 401

    d1.add_staff("editor@example.com", "editor")
    editor = make_client()
    body = {"email": "editor@example.com", "password": STAFF_PASSWORD}
    editor.post("/api/v1/cms/session", json=body)
    assert editor.put(status_url, json=change).status_code == 200
    assert editor.get("/api/v1/cms/restaurants/a/ordering").status_code == 200
    assert save_settings(editor).status_code == 403


def test_ordering_settings(staff, d1) -> None:
    url = "/api/v1/cms/restaurants/{}/ordering"
    assert staff.get(url.format("b")).json()["settings"] is None
    assert staff.get(url.format("a")).json()["settings"] == SETTINGS
    assert staff.get(url.format("zzz")).status_code == 404
    period = {"day": 0, "open": "10:00", "close": "02:00"}
    for changes in (
        {"taxRatePercent": "-1"},
        {"prepMinutes": 1},
        {"hours": []},
        {"hours": [{**period, "open": "25:00"}]},
        {"hours": [period, {"day": 0, "open": "03:00", "close": "04:00"}]},
        {"hours": [period, {"day": 1, "open": "01:00", "close": "03:00"}]},
        {"hours": [{**period, "day": 6}, {"day": 0, "open": "01:00", "close": "03:00"}]},
    ):
        assert save_settings(staff, **changes).status_code == 422, changes
    audit = d1.rows(
        "SELECT summary_json FROM audit_events WHERE action = 'restaurant.ordering_changed'"
    )
    assert json.loads(audit[0]["summary_json"])["taxRatePercent"] == "8.875"


def test_storefront_hours_come_from_ordering_hours(staff, guest) -> None:
    hours = guest.get("/api/v1/restaurants/a").json()["orderAheadHours"]
    assert hours in {"10:30 AM - 11:00 PM EST", "10:30 AM - 11:00 PM EDT"}
    weekend = [{"day": day, "open": "11:00", "close": "22:00"} for day in (5, 6)]
    assert save_settings(staff, hours=SETTINGS["hours"][:5] + weekend).status_code == 200
    hours = guest.get("/api/v1/restaurants/a").json()["orderAheadHours"]
    assert hours.startswith("Mon–Fri 10:30 AM - 11:00 PM, Sat–Sun 11:00 AM - 10:00 PM")
    # Without ordering settings the CSV text is used; this CSV has none.
    assert guest.get("/api/v1/restaurants/b").json()["orderAheadHours"] == ""
    listed = guest.get("/api/v1/restaurants").json()["items"]
    assert [item["orderAheadHours"][:7] for item in listed] == ["Mon–Fri", ""]


def test_settings_survive_a_restaurant_import(staff) -> None:
    body = {"restaurantsCsv": RESTAURANTS, "dryRun": False}
    assert staff.post("/api/v1/cms/catalog-imports", json=body).json()["applied"]
    saved = staff.get("/api/v1/cms/restaurants/a/ordering").json()
    assert saved["settings"] == SETTINGS


def at(*moment):
    return datetime(*moment, tzinfo=NEW_YORK).astimezone(timezone.utc)


def test_pickup_times_after_midnight_and_on_clock_changes() -> None:
    late = [OpeningHours(day, "17:00", "02:00") for day in range(7)]
    times = pickup_times(late, NEW_YORK, 15, at(2026, 12, 16, 1, 0))
    assert times.asap == at(2026, 12, 16, 1, 15)
    assert times.slots[-1] == at(2026, 12, 16, 2, 0)
    # 01:50 is too late for tonight; the next period opens at 17:00.
    times = pickup_times(late, NEW_YORK, 15, at(2026, 12, 16, 1, 50))
    assert times.asap is None and times.slots[0] == at(2026, 12, 16, 17, 15)
    # Clocks go back on 1 November 2026: the evening is unaffected.
    times = pickup_times(late, NEW_YORK, 15, at(2026, 11, 1, 18, 0))
    assert times.asap.isoformat() == "2026-11-01T18:15:00-05:00"


def test_pickup_times_with_a_break_and_a_day_off() -> None:
    hours = [OpeningHours(1, "11:00", "14:00"), OpeningHours(1, "17:00", "21:00")]
    times = pickup_times(hours, NEW_YORK, 30, at(2026, 12, 15, 15, 0))
    assert times.asap is None and times.slots[0] == at(2026, 12, 15, 17, 30)
    assert pickup_times(hours, NEW_YORK, 30, at(2026, 12, 16, 12, 0)).slots == []
