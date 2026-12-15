"""Customer registration, sign-in, sessions, throttling, and profile."""

import pytest

from app.features.customers import service as customer_service

ACCOUNT = "/api/v1/account"
SESSION = f"{ACCOUNT}/session"
PASSWORD = "chicken-dinner"
NEW = {
    "email": " Sam@Example.com ",
    "password": PASSWORD,
    "firstName": " Sam ",
    "lastName": "Lee",
    "phone": "(212) 555-0123",
}


@pytest.fixture()
def client(make_client):
    return make_client()


def sign_in(client, password=PASSWORD, email="sam@example.com", **headers):
    return client.post(
        SESSION, json={"email": email, "password": password}, headers=headers
    )


def test_register_signs_in_and_stores_no_secrets(client, d1) -> None:
    response = client.post(ACCOUNT, json=NEW)
    assert response.status_code == 201
    body = response.json()
    assert body == {
        "id": body["id"],
        "email": "sam@example.com",
        "firstName": "Sam",
        "lastName": "Lee",
        "phone": "+12125550123",
    }
    session, hint = response.headers.get_list("set-cookie")
    for attribute in ("HttpOnly", "Secure", "SameSite=lax", "Path=/"):
        assert attribute in session
    assert hint.startswith("crunchicks_signed_in=1;") and "HttpOnly" not in hint
    assert response.headers["cache-control"] == "no-store"
    assert client.get(ACCOUNT).json() == body

    stored = str(d1.rows("SELECT * FROM customers, customer_sessions"))
    assert PASSWORD not in stored
    assert client.cookies["crunchicks_session"] not in stored
    assert d1.rows("SELECT email_verified_at FROM customers") == [
        {"email_verified_at": None}
    ]


def test_email_can_be_registered_once(client, make_client, d1) -> None:
    client.post(ACCOUNT, json=NEW)
    other = make_client()
    response = other.post(ACCOUNT, json={**NEW, "password": "another-password"})
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "email_taken"
    assert "set-cookie" not in response.headers
    assert sign_in(other).status_code == 200
    assert d1.rows("SELECT COUNT(*) AS n FROM customers") == [{"n": 1}]


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("email", "not-an-email"),
        ("email", "a@b"),
        ("password", "too-short"),
        ("firstName", "   "),
        ("phone", "12345"),
    ],
)
def test_invalid_registration(client, d1, field, value) -> None:
    response = client.post(ACCOUNT, json={**NEW, field: value})
    assert response.status_code == 422
    assert response.json()["error"]["details"][0]["field"] == f"body.{field}"
    assert value.strip() == "" or value not in response.text
    assert d1.rows("SELECT id FROM customers") == []


def test_sign_in_and_out(client, make_client) -> None:
    client.post(ACCOUNT, json=NEW)
    other = make_client()
    wrong, unknown = (
        sign_in(other, password="wrong-password"),
        sign_in(other, email="nobody@example.com"),
    )
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json()["error"]["message"] == unknown.json()["error"]["message"]

    assert sign_in(other, email="SAM@example.com").status_code == 200
    token = other.cookies["crunchicks_session"]
    assert other.delete(SESSION).status_code == 204
    assert "crunchicks_signed_in" not in other.cookies
    other.cookies.set("crunchicks_session", token)
    assert other.get(ACCOUNT).status_code == 401
    assert client.get(ACCOUNT).status_code == 200


def test_session_expiry_and_disabled_account(client, d1) -> None:
    client.post(ACCOUNT, json=NEW)
    d1.run(lambda db: db.execute("UPDATE customers SET status = 'disabled'"))
    assert client.get(ACCOUNT).status_code == 401
    assert sign_in(client).status_code == 401
    d1.run(lambda db: db.execute("UPDATE customers SET status = 'active'"))
    assert client.get(ACCOUNT).status_code == 200
    d1.run(lambda db: db.execute("UPDATE customer_sessions SET expires_at = 1"))
    assert client.get(ACCOUNT).status_code == 401


def test_repeated_attempts_are_throttled_per_address(client) -> None:
    client.post(ACCOUNT, json=NEW)
    here, elsewhere = {"X-Client-IP": "192.0.2.1"}, {"X-Client-IP": "192.0.2.2"}
    for _ in range(5):
        assert sign_in(client, password="wrong-password", **here).status_code == 401
    blocked = sign_in(client, **here)
    assert blocked.status_code == 429 and blocked.headers["retry-after"] == "900"
    assert sign_in(client, **elsewhere).status_code == 200


def test_registrations_are_throttled_per_address(client, monkeypatch) -> None:
    monkeypatch.setattr(customer_service, "MAX_REGISTRATIONS_PER_IP", 2)
    codes = [
        client.post(ACCOUNT, json={**NEW, "email": f"{n}@example.com"}).status_code
        for n in range(3)
    ]
    assert codes == [201, 201, 429]


def test_update_profile(client) -> None:
    client.post(ACCOUNT, json=NEW)
    response = client.put(
        ACCOUNT, json={"firstName": "Samira", "lastName": "Lee", "phone": ""}
    )
    assert response.json()["firstName"] == "Samira"
    assert client.get(ACCOUNT).json() == response.json()
    assert response.json()["phone"] is None


def test_change_password_signs_out_other_devices(client, make_client) -> None:
    client.post(ACCOUNT, json=NEW)
    other = make_client()
    sign_in(other)
    url = f"{ACCOUNT}/password"
    body = {"currentPassword": "wrong-password", "newPassword": "new-password-1"}
    assert client.put(url, json=body).status_code == 401
    body["currentPassword"] = PASSWORD
    assert client.put(url, json=body).status_code == 204
    assert client.get(ACCOUNT).status_code == 200
    assert other.get(ACCOUNT).status_code == 401
    assert sign_in(other).status_code == 401
    assert sign_in(other, password="new-password-1").status_code == 200


def test_cross_site_writes_are_rejected(client) -> None:
    for method, url in (("post", ACCOUNT), ("post", SESSION), ("delete", SESSION)):
        response = getattr(client, method)(url, headers={"Sec-Fetch-Site": "cross-site"})
        assert response.status_code == 403


def test_customer_session_does_not_open_the_cms(client) -> None:
    client.post(ACCOUNT, json=NEW)
    token = client.cookies["crunchicks_session"]
    client.cookies.set("crunchicks_cms_session", token)
    assert client.get("/api/v1/cms/session").status_code == 401
