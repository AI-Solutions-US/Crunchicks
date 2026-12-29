"""Points: earned by completed orders, kept in a ledger, and lost after a while."""

from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from types import SimpleNamespace
import uuid

import pytest

from app.features.rewards import points as points_module, service as rewards_service
from tests.conftest import STAFF_PASSWORD
from tests.test_orders_api import (  # noqa: F401 (fixtures)
    NOON,
    SODA,
    error,
    guest,
    noon,
    place,
    quote,
    set_time,
    staff,
)

CMS = "/api/v1/cms/rewards"
# The default order costs $30.97 before tax.
EARNED = 309


@pytest.fixture()
def clock(monkeypatch):
    """Moves the time of orders, points, and settings."""

    def at(moment):
        set_time(monkeypatch, moment)
        monkeypatch.setattr(points_module, "_now", lambda: int(moment.timestamp()))
        monkeypatch.setattr(
            rewards_service, "datetime", SimpleNamespace(now=lambda zone: moment)
        )

    at(NOON)
    return at


@pytest.fixture(autouse=True)
def ledger_matches_balance(d1):
    yield
    wrong = d1.rows(
        "SELECT * FROM (SELECT customer_id, balance, (SELECT COALESCE(SUM(points), 0) "
        "FROM reward_ledger_entries AS e WHERE e.customer_id = a.customer_id) AS total "
        "FROM reward_accounts AS a) WHERE balance <> total"
    )
    assert wrong == []


@pytest.fixture()
def admin(staff, clock):  # noqa: F811
    program(staff, enabled=True)
    return staff


@pytest.fixture()
def sam(admin, make_client):
    return register(make_client, "sam@example.com")


def register(make_client, email):
    client = make_client(ordering_enabled=True)
    body = {"email": email, "password": "chicken-dinner", "firstName": "Sam", "lastName": "Lee"}
    assert client.post("/api/v1/account", json=body).status_code == 201
    return client


def program(client, **changes):
    current = client.get(CMS).json()["program"]
    response = client.put(f"{CMS}/program", json={**current, **changes})
    assert response.status_code == 200, response.text


def move(client, order, *statuses):
    current = order["status"]
    for status in statuses:
        response = client.put(
            f"/api/v1/cms/orders/{order['id']}/status",
            json={"current": current, "status": status},
        )
        assert response.status_code == 200, response.text
        current = status


def complete(client, order):
    move(client, order, "preparing", "ready", "completed")


def ordered(client):
    response = place(client)
    assert response.status_code == 201, response.text
    return response.json()


def balance(client):
    response = client.get("/api/v1/account/rewards")
    assert response.status_code == 200, response.text
    return response.json()


def history(client):
    items = client.get("/api/v1/account/rewards/history").json()["items"]
    return [(item["kind"], item["points"]) for item in items]


def find(client, email="sam@example.com"):
    return client.post(f"{CMS}/accounts/find", json={"email": email})


def adjust(client, points, expected, reason="Order was late"):
    customer_id = find(client).json()["customerId"]
    return client.post(
        f"{CMS}/accounts/{customer_id}/adjustments",
        json={"points": points, "reason": reason, "expectedBalance": expected},
    )


def test_a_completed_order_earns_points_before_tax(admin, sam) -> None:
    assert quote(sam)["rewardPoints"] == EARNED
    order = ordered(sam)
    assert order["rewardPoints"] == EARNED
    move(admin, order, "preparing", "ready")
    assert balance(sam) == {"enabled": True, "points": 0, "expiresAt": None}
    move(admin, {**order, "status": "ready"}, "completed")
    assert balance(sam)["points"] == EARNED
    assert balance(sam)["expiresAt"] == "2027-06-13T17:05:00Z"
    entry = sam.get("/api/v1/account/rewards/history").json()["items"][0]
    assert (entry["kind"], entry["points"], entry["orderNumber"]) == (
        "earned", EARNED, order["number"],
    )
    assert "reason" not in entry


def test_points_are_rounded_down(admin, sam) -> None:
    assert quote(sam, SODA)["rewardPoints"] == 19  # $1.99


def test_completing_twice_earns_once(admin, sam) -> None:
    order = ordered(sam)
    complete(admin, order)
    again = admin.put(
        f"/api/v1/cms/orders/{order['id']}/status",
        json={"current": "ready", "status": "completed"},
    )
    assert again.status_code in (200, 409)
    assert history(sam) == [("earned", EARNED)]


def test_a_cancelled_order_earns_nothing(admin, sam) -> None:
    move(admin, ordered(sam), "preparing", "cancelled")
    assert balance(sam)["points"] == 0
    assert history(sam) == []


def test_guests_earn_nothing_but_see_what_an_account_would_earn(admin, guest) -> None:  # noqa: F811
    assert quote(guest)["rewardPoints"] == EARNED
    order = ordered(guest)
    assert order["rewardPoints"] is None
    complete(admin, order)


def test_only_the_customer_sees_the_points_of_an_order(admin, sam, guest) -> None:  # noqa: F811
    url = f"/api/v1/orders/{ordered(sam)['id']}"
    assert sam.get(url).json()["rewardPoints"] == EARNED
    assert guest.get(url).json()["rewardPoints"] is None
    assert sam.get("/api/v1/account/orders").json()["items"][0]["rewardPoints"] == EARNED


def test_the_daily_limit_counts_the_restaurants_day(admin, sam, clock) -> None:
    program(admin, earningOrdersPerDay=2)
    first = ordered(sam)
    ordered(sam)
    assert quote(sam)["rewardPoints"] is None
    assert ordered(sam)["rewardPoints"] is None
    # A cancelled order makes room again.
    move(admin, first, "cancelled")
    assert ordered(sam)["rewardPoints"] == EARNED
    # 20:30 in New York is already the next day in UTC, but not there.
    clock(NOON + timedelta(hours=8, minutes=25))
    assert ordered(sam)["rewardPoints"] is None
    clock(NOON + timedelta(days=1))
    assert ordered(sam)["rewardPoints"] == EARNED


def test_orders_placed_at_once_stay_within_the_limit(admin, sam, d1) -> None:
    program(admin, earningOrdersPerDay=1)
    with ThreadPoolExecutor(4) as pool:
        results = list(pool.map(lambda _: place(sam).status_code, range(4)))
    assert results == [201] * 4
    assert len(d1.rows("SELECT 1 FROM orders WHERE reward_points IS NOT NULL")) == 1


def test_a_placed_order_keeps_its_points_when_settings_change(admin, sam) -> None:
    order = ordered(sam)
    program(admin, pointsPerDollar=1)
    assert ordered(sam)["rewardPoints"] == 30
    program(admin, enabled=False)
    assert ordered(sam)["rewardPoints"] is None
    complete(admin, order)
    assert balance(sam) == {"enabled": False, "points": EARNED, "expiresAt": None}


def test_points_expire_and_new_ones_do_not_bring_them_back(admin, sam, clock) -> None:
    complete(admin, ordered(sam))
    clock(NOON + timedelta(days=179))
    assert balance(sam)["points"] == EARNED
    clock(NOON + timedelta(days=181))
    complete(admin, ordered(sam))
    assert balance(sam)["points"] == EARNED
    assert history(sam) == [("earned", EARNED), ("expired", -EARNED), ("earned", EARNED)]
    clock(NOON + timedelta(days=500))
    assert balance(sam)["points"] == 0
    assert balance(sam)["points"] == 0
    assert len(history(sam)) == 4


def test_each_completed_order_starts_the_time_again(admin, sam, clock) -> None:
    complete(admin, ordered(sam))
    clock(NOON + timedelta(days=170))
    program(admin, earningOrdersPerDay=1)
    ordered(sam)
    late = ordered(sam)
    assert late["rewardPoints"] is None
    complete(admin, late)
    clock(NOON + timedelta(days=300))
    assert balance(sam)["points"] == EARNED


def test_a_shorter_expiry_leaves_a_month(admin, sam, clock) -> None:
    complete(admin, ordered(sam))
    clock(NOON + timedelta(days=100))
    program(admin, expiryDays=60)
    clock(NOON + timedelta(days=129))
    assert balance(sam)["points"] == EARNED
    clock(NOON + timedelta(days=131))
    assert balance(sam)["points"] == 0


def test_nothing_expires_during_a_pause(admin, sam, clock) -> None:
    complete(admin, ordered(sam))
    program(admin, enabled=False)
    clock(NOON + timedelta(days=400))
    assert balance(sam)["points"] == EARNED
    program(admin, enabled=True)
    clock(NOON + timedelta(days=400 + 179))
    assert balance(sam)["points"] == EARNED
    clock(NOON + timedelta(days=400 + 181))
    assert balance(sam)["points"] == 0


def test_staff_add_and_remove_points(admin, sam, d1) -> None:
    response = adjust(admin, 100, 0)
    assert response.status_code == 200, response.text
    found = response.json()
    assert found["balance"]["points"] == 100
    assert found["entries"][0]["reason"] == "Order was late"
    assert found["entries"][0]["staffName"] == "Admin"
    # Sent twice by accident: the balance is no longer what the admin saw.
    assert error(adjust(admin, 100, 0)) == (409, "edit_conflict")
    assert error(adjust(admin, -101, 100)) == (422, "invalid_edit")
    assert error(adjust(admin, 0, 100)) == (422, "invalid_edit")
    assert adjust(admin, 5, 100, reason=" ").status_code == 422
    assert adjust(admin, -100, 100).status_code == 200
    assert balance(sam)["points"] == 0
    assert history(sam) == [("adjusted", -100), ("adjusted", 100)]
    event = d1.rows("SELECT * FROM audit_events WHERE action = 'reward_points.adjusted'")[0]
    assert event["subject_customer_id"] == found["customerId"]
    assert "late" not in event["summary_json"]


def test_finding_a_customer(admin, sam) -> None:
    assert find(admin, " SAM@example.com ").json()["name"] == "Sam Lee"
    assert error(find(admin, "nobody@example.com")) == (404, "customer_not_found")


def test_history_comes_in_pages(admin, sam) -> None:
    for total in range(25):
        assert adjust(admin, 1, total).status_code == 200
    first = sam.get("/api/v1/account/rewards/history").json()
    rest = sam.get(
        "/api/v1/account/rewards/history", params={"before": first["nextBefore"]}
    ).json()
    assert (len(first["items"]), len(rest["items"]), rest["nextBefore"]) == (20, 5, None)
    assert len({item["id"] for item in first["items"] + rest["items"]}) == 25


def test_points_are_private(admin, sam, guest, make_client, d1) -> None:  # noqa: F811
    adjust(admin, 50, 0)
    alex = register(make_client, "alex@example.com")
    assert balance(alex)["points"] == 0
    assert history(alex) == []
    for path in ("/api/v1/account/rewards", "/api/v1/account/rewards/history"):
        assert guest.get(path).status_code == 401
    d1.add_staff("editor@example.com", "editor")
    editor = make_client()
    body = {"email": "editor@example.com", "password": STAFF_PASSWORD}
    assert editor.post("/api/v1/cms/session", json=body).status_code == 200
    for client, status in ((editor, 403), (sam, 401)):
        assert find(client).status_code == status
        path = f"{CMS}/accounts/{uuid.uuid4().hex}/adjustments"
        assert client.post(path, json={}).status_code == status


def test_earning_is_off_while_ordering_is_off(admin, make_client) -> None:
    closed = make_client(ordering_enabled=False)
    assert closed.get("/api/v1/rewards").json()["earning"] is False
    assert quote(closed)["rewardPoints"] is None
    assert admin.get("/api/v1/rewards").json()["earning"] is True
