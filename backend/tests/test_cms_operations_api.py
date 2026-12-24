"""Staff accounts, the activity log, and restoring an earlier menu."""

import pytest

from tests.conftest import STAFF_PASSWORD
from tests.test_catalog_import_api import MENU, RESTAURANTS, menu_items, send

SESSION = "/api/v1/cms/session"
STAFF = "/api/v1/cms/staff"
ACTIVITY = "/api/v1/cms/activity"
VERSIONS = "/api/v1/cms/menu-versions"


def sign_in(client, email, password=STAFF_PASSWORD):
    return client.post(SESSION, json={"email": email, "password": password})


@pytest.fixture()
def signed_in(d1, make_client):
    def build(role, email=None):
        email = email or f"{role}@example.com"
        d1.add_staff(email, role)
        client = make_client()
        assert sign_in(client, email).status_code == 200
        return client

    return build


@pytest.fixture()
def admin(signed_in):
    return signed_in("admin")


def add(admin, email="cook@example.com", role="editor"):
    response = admin.post(
        STAFF, json={"email": email, "displayName": "Cook", "role": role}
    )
    assert response.status_code == 201, response.text
    return response.json()


def change(client, account, **changes):
    return client.put(f"{STAFF}/{account['id']}", json={**account, **changes})


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("GET", STAFF),
        ("POST", STAFF),
        ("PUT", f"{STAFF}/x"),
        ("POST", f"{STAFF}/x/password-reset"),
        ("GET", ACTIVITY),
        ("GET", VERSIONS),
        ("POST", f"{VERSIONS}/x/restore"),
    ],
)
def test_admins_only(signed_in, make_client, method, path) -> None:
    assert make_client().request(method, path, json={}).status_code == 401
    assert signed_in("editor").request(method, path, json={}).status_code == 403


def test_new_account_can_sign_in_with_the_password_shown_once(admin, make_client, d1) -> None:
    created = add(admin, email=" Cook@Example.com ")
    assert created["account"]["email"] == "cook@example.com"
    assert sign_in(make_client(), "cook@example.com", created["password"]).status_code == 200
    listed = admin.get(STAFF)
    assert created["password"] not in listed.text and "hash" not in listed.text.lower()
    assert listed.headers["cache-control"] == "no-store"
    assert created["password"] not in str(d1.rows("SELECT * FROM audit_events"))
    again = admin.post(
        STAFF, json={"email": "cook@example.com", "displayName": "B", "role": "admin"}
    )
    assert (again.status_code, again.json()["error"]["code"]) == (409, "staff_exists")


def test_disabling_signs_the_account_out_at_once(admin, make_client) -> None:
    created = add(admin)
    cook = make_client()
    sign_in(cook, "cook@example.com", created["password"])
    assert change(admin, created["account"], status="disabled").status_code == 200
    assert cook.get(SESSION).status_code == 401
    assert sign_in(cook, "cook@example.com", created["password"]).status_code == 401


def test_stale_change_is_refused(admin) -> None:
    account = add(admin)["account"]
    assert change(admin, account, role="admin").status_code == 200
    stale = change(admin, account, displayName="Other")
    assert (stale.status_code, stale.json()["error"]["code"]) == (409, "edit_conflict")


def test_admins_cannot_lock_themselves_out(admin, d1) -> None:
    me = admin.get(STAFF).json()["items"][0]
    for changes in ({"role": "editor"}, {"status": "disabled"}):
        assert change(admin, me, **changes).json()["error"]["code"] == "own_account"
    assert admin.post(f"{STAFF}/{me['id']}/password-reset").status_code == 409
    assert change(admin, me, displayName="New Name").json()["displayName"] == "New Name"


def test_last_active_admin_is_kept_when_two_admins_act_at_once(admin, d1) -> None:
    from app.features.staff_admin.repository import D1StaffAdminRepository

    me = admin.get(STAFF).json()["items"][0]

    async def demote(database):
        return await D1StaffAdminRepository(database).update(
            me["id"], display_name="A", role="editor", status="active",
            seen_updated_at=me["updatedAt"], summary={}, actor_id="other",
        )

    assert d1.run(demote) is False
    assert d1.rows("SELECT role FROM staff_users") == [{"role": "admin"}]


def test_password_reset_unlocks_and_replaces_the_password(admin, make_client) -> None:
    created = add(admin)
    cook = make_client()
    sign_in(cook, "cook@example.com", created["password"])
    locked = make_client()
    for _ in range(5):
        sign_in(locked, "cook@example.com", "wrong-password-1")
    assert sign_in(locked, "cook@example.com", created["password"]).status_code == 429

    reset = admin.post(f"{STAFF}/{created['account']['id']}/password-reset").json()
    assert cook.get(SESSION).status_code == 401
    assert sign_in(locked, "cook@example.com", created["password"]).status_code == 401
    assert sign_in(locked, "cook@example.com", reset["password"]).status_code == 200


def test_activity_lists_every_event_once_across_pages(admin, d1) -> None:
    add(admin)
    first = admin.get(ACTIVITY).json()
    assert [item["action"] for item in first["items"]] == ["staff.created"]
    assert first["items"][0]["actorName"] == "Admin"
    assert first["items"][0]["resourceName"] == "Cook"
    assert len(admin.get(ACTIVITY, params={"signIns": True}).json()["items"]) == 2

    # Many events in the same instant must not be skipped or repeated.
    d1.run(
        lambda db: db.execute(
            "WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 119) "
            "INSERT INTO audit_events (id, occurred_at, actor_type, action) "
            "SELECT 'e' || i, '2026-01-01T00:00:00+00:00', 'system', 'x' FROM n"
        )
    )
    seen, before = [], None
    while True:
        page = admin.get(ACTIVITY, params={"before": before} if before else {}).json()
        seen += [item["id"] for item in page["items"]]
        before = page["nextBefore"]
        if before is None:
            break
    assert len(seen) == len(set(seen)) == 120


def test_restoring_brings_back_menu_and_prices(admin, d1) -> None:
    send(admin, restaurantsCsv=RESTAURANTS, menuCsv=MENU)
    before = {key: menu_items(admin, key) for key in "ab"}
    send(admin, menuCsv="category,product,price\nNew,Only Item,1.00\n")
    assert menu_items(admin, "a") == {"only-item": "1.00"}

    current, earlier = admin.get(VERSIONS).json()["items"]
    assert (current["current"], earlier["current"], earlier["products"]) == (True, False, 2)
    url = f"{VERSIONS}/{earlier['id']}/restore"
    stale = admin.post(url, json={"currentReleaseId": "older"})
    assert (stale.status_code, stale.json()["error"]["code"]) == (409, "edit_conflict")
    assert menu_items(admin, "a") == {"only-item": "1.00"}

    restored = admin.post(url, json={"currentReleaseId": current["id"]})
    assert restored.status_code == 200, restored.text
    assert {key: menu_items(admin, key) for key in "ab"} == before
    assert d1.rows(
        "SELECT COUNT(*) AS n FROM catalog_releases WHERE status = 'published'"
    ) == [{"n": 1}]

    # Editing and importing keep working after a restore.
    assert admin.get("/api/v1/cms/catalog").json()["releaseId"] == earlier["id"]
    send(admin, menuCsv="category,product,price\nNew,Third,2.00\n")
    assert menu_items(admin, "b") == {"third": "2.00"}
    assert admin.post(f"{VERSIONS}/nope/restore", json={"currentReleaseId": "x"}).status_code == 404


def test_versions_name_restaurants_they_have_no_prices_for(admin) -> None:
    send(admin, restaurantsCsv=RESTAURANTS, menuCsv="category,product,price,restaurants\nA,X,1.00,a\n")
    assert admin.get(VERSIONS).json()["items"][0]["restaurantsWithoutPrices"] == ["Store B"]
