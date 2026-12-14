from fastapi.testclient import TestClient
from pydantic import BaseModel

from app.api.v1.router import api_router
from app.core.config import Settings
from app.core.errors import ApplicationError
from app.main import APP_VERSION, create_app


class FakeDatabase:
    async def connect(self) -> None:
        return None

    async def ping(self) -> None:
        return None

    async def close(self) -> None:
        return None


class EchoPayload(BaseModel):
    name: str


def _app(settings: Settings | None = None):
    return create_app(settings=settings, database=FakeDatabase())


def test_openapi_exposes_versioned_contract_and_health_routes() -> None:
    app = _app()

    with TestClient(app) as client:
        response = client.get("/openapi.json")

    assert response.status_code == 200
    schema = response.json()
    assert schema["info"]["version"] == APP_VERSION
    assert "/health" in schema["paths"]
    assert "/ready" in schema["paths"]
    assert api_router.prefix == "/api/v1"


def test_unknown_route_returns_shared_error_envelope() -> None:
    app = _app()

    with TestClient(app) as client:
        response = client.get("/does-not-exist")

    assert response.status_code == 404
    assert response.headers["Cache-Control"] == "no-store"
    body = response.json()
    assert body["error"]["code"] == "not_found"
    assert body["error"]["message"] == "Not Found"
    assert body["error"]["requestId"] == response.headers["X-Request-ID"]


def test_valid_request_id_is_propagated() -> None:
    app = _app()

    with TestClient(app) as client:
        response = client.get("/health", headers={"X-Request-ID": "req-123"})

    assert response.status_code == 200
    assert response.headers["X-Request-ID"] == "req-123"


def test_invalid_request_id_is_replaced() -> None:
    app = _app()

    with TestClient(app) as client:
        response = client.get("/health", headers={"X-Request-ID": "bad id!"})

    assert response.status_code == 200
    request_id = response.headers["X-Request-ID"]
    assert request_id != "bad id!"
    assert len(request_id) == 32


def test_validation_errors_use_shared_error_envelope() -> None:
    app = _app()

    @app.post("/test/validation")
    async def validate(payload: EchoPayload) -> dict[str, str]:
        return {"name": payload.name}

    with TestClient(app) as client:
        response = client.post("/test/validation", json={})

    assert response.status_code == 422
    body = response.json()
    assert body["error"]["code"] == "validation_error"
    assert body["error"]["message"] == "Request validation failed."
    assert body["error"]["details"] == [
        {
            "code": "missing",
            "field": "body.name",
            "message": "Field required",
        }
    ]
    assert body["error"]["requestId"] == response.headers["X-Request-ID"]


def test_application_errors_map_to_their_status_and_code() -> None:
    app = _app()

    @app.get("/test/conflict")
    async def conflict() -> None:
        raise ApplicationError(
            "Already exists.",
            code="already_exists",
            status_code=409,
            headers={"X-Test-Header": "present"},
        )

    with TestClient(app) as client:
        response = client.get("/test/conflict")

    assert response.status_code == 409
    body = response.json()
    assert body["error"]["code"] == "already_exists"
    assert body["error"]["message"] == "Already exists."
    assert response.headers["X-Test-Header"] == "present"


def test_unexpected_errors_do_not_leak_internal_details() -> None:
    app = _app()

    @app.get("/test/unexpected")
    async def unexpected() -> None:
        raise RuntimeError("sensitive internal detail")

    with TestClient(app, raise_server_exceptions=False) as client:
        response = client.get(
            "/test/unexpected",
            headers={"X-Request-ID": "unexpected-123"},
        )

    assert response.status_code == 500
    body = response.json()
    assert body["error"]["code"] == "internal_error"
    assert body["error"]["message"] == "An unexpected error occurred."
    assert body["error"]["requestId"] == "unexpected-123"
    assert response.headers["X-Request-ID"] == "unexpected-123"
    assert "sensitive internal detail" not in response.text


def test_cors_preflight_allows_configured_origin() -> None:
    settings = Settings(
        _env_file=None,
        cors_origins=["http://localhost:3000"],
    )
    app = _app(settings)

    with TestClient(app) as client:
        response = client.options(
            "/health",
            headers={
                "Origin": "http://localhost:3000",
                "Access-Control-Request-Method": "GET",
            },
        )

    assert response.status_code == 200
    assert (
        response.headers["Access-Control-Allow-Origin"]
        == "http://localhost:3000"
    )
    assert "GET" in response.headers["Access-Control-Allow-Methods"]


def test_cors_preflight_rejects_unconfigured_origin() -> None:
    settings = Settings(
        _env_file=None,
        cors_origins=["http://localhost:3000"],
    )
    app = _app(settings)

    with TestClient(app) as client:
        response = client.options(
            "/health",
            headers={
                "Origin": "http://untrusted.example",
                "Access-Control-Request-Method": "GET",
            },
        )

    assert response.status_code == 400
    assert "Access-Control-Allow-Origin" not in response.headers
