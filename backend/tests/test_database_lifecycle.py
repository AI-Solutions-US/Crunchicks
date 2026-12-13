from fastapi.testclient import TestClient

from app.db.errors import DatabaseUnavailableError
from app.main import create_app


class FakeDatabase:
    def __init__(self, *, available: bool = True) -> None:
        self.available = available
        self.connected = False
        self.closed = False

    async def connect(self) -> None:
        self.connected = True

    async def ping(self) -> None:
        if not self.available:
            raise DatabaseUnavailableError

    async def close(self) -> None:
        self.closed = True


def test_health_does_not_depend_on_database() -> None:
    database = FakeDatabase(available=False)
    app = create_app(database=database)

    with TestClient(app) as client:
        response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
    assert database.connected
    assert database.closed


def test_readiness_checks_database() -> None:
    database = FakeDatabase()
    app = create_app(database=database)

    with TestClient(app) as client:
        response = client.get("/ready")

    assert response.status_code == 200
    assert response.json() == {"status": "ready"}


def test_readiness_returns_service_unavailable_when_database_is_down() -> None:
    database = FakeDatabase(available=False)
    app = create_app(database=database)

    with TestClient(app) as client:
        response = client.get("/ready")

    assert response.status_code == 503
    body = response.json()
    assert body["error"]["code"] == "service_unavailable"
    assert body["error"]["message"] == "Database unavailable"
    assert body["error"]["details"] == []
    assert body["error"]["requestId"] == response.headers["X-Request-ID"]
