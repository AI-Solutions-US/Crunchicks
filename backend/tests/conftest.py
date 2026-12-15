"""Shared fixtures: a migrated local D1 file and an API client on top of it."""

import asyncio
from pathlib import Path

from fastapi.testclient import TestClient
import pytest

from app.core.config import Settings
from app.db.d1 import D1Database
from app.db.migrations import apply_migrations
from app.main import create_app
from scripts.d1.staff import build_upsert, save

STAFF_PASSWORD = "correct-horse-battery"


class LocalD1:
    """Synchronous access to a local D1 file for test setup and assertions."""

    def __init__(self, path: Path) -> None:
        self.path = path

    def run(self, action):
        async def scenario():
            database = D1Database.local(self.path)
            await database.connect()
            try:
                return await action(database)
            finally:
                await database.close()

        return asyncio.run(scenario())

    def rows(self, sql: str, *params):
        return self.run(lambda database: database.fetch_all(sql, *params))

    def add_staff(self, email: str, role: str, password: str = STAFF_PASSWORD) -> None:
        async def action(database: D1Database) -> None:
            statement = await build_upsert(email, role.title(), role, password)
            await save(database, email, statement)

        self.run(action)


@pytest.fixture()
def d1(tmp_path: Path) -> LocalD1:
    local = LocalD1(tmp_path / "d1.sqlite")
    local.run(apply_migrations)
    return local


@pytest.fixture()
def make_client(d1: LocalD1):
    """Build API clients with separate cookie jars, all on the same database."""

    clients: list[TestClient] = []

    def build(**overrides) -> TestClient:
        settings = Settings(
            _env_file=None, d1_mode="local", d1_local_path=d1.path, **overrides
        )
        # https, because the session cookie is Secure.
        client = TestClient(create_app(settings=settings), base_url="https://testserver")
        client.__enter__()
        clients.append(client)
        return client

    yield build
    for client in clients:
        client.__exit__(None, None, None)
