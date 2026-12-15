"""CMS sign-in, sessions, throttling, and password changes."""

import asyncio
import time

import pytest

from app.features.staff import service as staff_service
from app.features.staff.passwords import hash_password, verify_password
from scripts.d1.sql import render_statement
from scripts.d1.staff import build_upsert
from tests.conftest import STAFF_PASSWORD

SESSION = "/api/v1/cms/session"
EMAIL = "owner@example.com"


def sign_in(client, email=EMAIL, password=STAFF_PASSWORD, **headers):
    return client.post(
        SESSION, json={"email": email, "password": password}, headers=headers
    )


@pytest.fixture()
def client(d1, make_client):
    d1.add_staff(EMAIL, "admin")
    return make_client()


def test_sign_in_sets_protected_cookie_and_returns_user(client, d1) -> None:
    response = sign_in(client, email="  Owner@Example.com ")

    assert response.status_code == 200
    body = response.json()
    assert (body["email"], body["role"], body["displayName"]) == (EMAIL, "admin", "Admin")
    assert "password" not in response.text.lower()
    cookie = response.headers["set-cookie"]
    for attribute in ("HttpOnly", "Secure", "SameSite=lax", "Path=/"):
        assert attribute in cookie
    assert client.get(SESSION).json() == body

    token = client.cookies["crunchicks_cms_session"]
    assert token not in str(d1.rows("SELECT * FROM staff_sessions"))
    assert d1.rows("SELECT action FROM audit_events") == [{"action": "staff.signed_in"}]


def test_session_requires_valid_cookie(client) -> None:
    assert client.get(SESSION).status_code == 401
    client.cookies.set("crunchicks_cms_session", "forged")
    response = client.get(SESSION)
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"


def test_wrong_password_and_unknown_email_look_the_same(client) -> None:
    wrong = sign_in(client, password="wrong-password-123")
    unknown = sign_in(client, email="nobody@example.com")
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json()["error"]["message"] == unknown.json()["error"]["message"]
    assert "set-cookie" not in wrong.headers


def test_disabled_account_cannot_sign_in_and_loses_its_session(client, d1) -> None:
    sign_in(client)
    d1.run(lambda db: db.execute("UPDATE staff_users SET status = 'disabled'"))
    assert client.get(SESSION).status_code == 401
    assert sign_in(client).status_code == 401


def test_expired_session_is_rejected(client, d1) -> None:
    sign_in(client)
    d1.run(
        lambda db: db.execute(
            "UPDATE staff_sessions SET expires_at = ?", int(time.time()) - 1
        )
    )
    assert client.get(SESSION).status_code == 401


def test_sign_out_revokes_the_session_on_the_server(client) -> None:
    sign_in(client)
    token = client.cookies["crunchicks_cms_session"]
    assert client.delete(SESSION).status_code == 204
    client.cookies.set("crunchicks_cms_session", token)
    assert client.get(SESSION).status_code == 401


def test_repeated_failures_are_throttled_per_address(client) -> None:
    attacker = {"X-Client-IP": "203.0.113.9"}
    for _ in range(staff_service.MAX_FAILURES_PER_ACCOUNT_AND_IP):
        assert sign_in(client, password="nope", **attacker).status_code == 401
    blocked = sign_in(client, **attacker)
    assert blocked.status_code == 429
    assert blocked.headers["retry-after"] == "900"
    # The real owner, elsewhere, is not locked out.
    assert sign_in(client, **{"X-Client-IP": "198.51.100.7"}).status_code == 200


def test_trying_many_accounts_from_one_address_is_throttled(client) -> None:
    attacker = {"X-Client-IP": "203.0.113.9"}
    for index in range(staff_service.MAX_FAILURES_PER_IP):
        sign_in(client, email=f"user{index}@example.com", **attacker)
    assert sign_in(client, **attacker).status_code == 429


def test_cross_site_requests_are_rejected(client) -> None:
    for site in ("cross-site", "same-site"):
        assert sign_in(client, **{"Sec-Fetch-Site": site}).status_code == 403
    assert sign_in(client, **{"Sec-Fetch-Site": "same-origin"}).status_code == 200
    evil = client.delete(SESSION, headers={"Sec-Fetch-Site": "cross-site"})
    assert evil.status_code == 403
    assert client.get(SESSION).status_code == 200


def test_change_password_ends_other_sessions(client, make_client) -> None:
    other = make_client()
    sign_in(client)
    sign_in(other)
    url = f"{SESSION}/password"
    new = "a-brand-new-password"

    wrong = client.put(url, json={"currentPassword": "nope", "newPassword": new})
    assert wrong.status_code == 401
    short = client.put(url, json={"currentPassword": STAFF_PASSWORD, "newPassword": "short"})
    assert short.status_code == 422
    ok = client.put(url, json={"currentPassword": STAFF_PASSWORD, "newPassword": new})
    assert ok.status_code == 204

    assert client.get(SESSION).status_code == 200
    assert other.get(SESSION).status_code == 401
    assert sign_in(other).status_code == 401
    assert sign_in(other, password=new).status_code == 200


def test_password_hashes_are_salted_and_reject_malformed_values() -> None:
    async def scenario() -> None:
        first, second = await hash_password("secret"), await hash_password("secret")
        assert first != second
        assert await verify_password("secret", first)
        assert not await verify_password("Secret", first)
        for malformed in ("", "plain", "md5$1$00$00", "pbkdf2_sha256$x$00$00"):
            assert not await verify_password("secret", malformed)

    asyncio.run(scenario())


def test_printed_sql_creates_a_working_account(d1, make_client) -> None:
    statement = asyncio.run(
        build_upsert("Chef@Example.com", "Chef O'Neil", "editor", STAFF_PASSWORD)
    )
    d1.run(lambda db: db.execute(render_statement(statement).rstrip(";")))
    response = sign_in(make_client(), email="chef@example.com")
    assert response.json()["displayName"] == "Chef O'Neil"
