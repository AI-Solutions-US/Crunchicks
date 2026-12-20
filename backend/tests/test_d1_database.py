import asyncio
import json
import sqlite3

import httpx
import pytest

from app.core.config import Settings
from app.db.d1 import D1Database, Statement
from app.db.errors import DatabaseUnavailableError
from app.db.migrations import apply_migrations, load_migrations, split_sql


def _run(coro):
    return asyncio.run(coro)


# --- Local SQLite mode -----------------------------------------------------


def test_local_database_round_trip_and_foreign_keys(tmp_path) -> None:
    async def scenario() -> None:
        database = D1Database.local(tmp_path / "nested" / "d1.sqlite")
        await database.connect()
        try:
            await database.ping()
            assert await database.fetch_one("PRAGMA foreign_keys") == {
                "foreign_keys": 1
            }
            await apply_migrations(database)
            with pytest.raises(DatabaseUnavailableError):
                # restaurant_catalogs requires an existing restaurant/release.
                await database.execute(
                    "INSERT INTO restaurant_catalogs VALUES (?, ?, ?)",
                    "missing",
                    "missing",
                    "2026-01-01",
                )
        finally:
            await database.close()

    _run(scenario())


def test_local_ping_fails_when_not_connected(tmp_path) -> None:
    database = D1Database.local(tmp_path / "d1.sqlite")
    with pytest.raises(DatabaseUnavailableError):
        _run(database.ping())


def test_migrations_are_idempotent_and_tracked(tmp_path) -> None:
    async def scenario() -> tuple[list[str], list[str], list[str]]:
        database = D1Database.local(tmp_path / "d1.sqlite")
        await database.connect()
        try:
            first = await apply_migrations(database)
            second = await apply_migrations(database)
            rows = await database.fetch_all("SELECT name FROM d1_migrations")
            return first, second, [row["name"] for row in rows]
        finally:
            await database.close()

    first, second, tracked = _run(scenario())
    assert first == [migration.name for migration in load_migrations()]
    assert second == []
    assert tracked == first


def test_schema_rejects_invalid_money_and_json(tmp_path) -> None:
    async def scenario() -> None:
        database = D1Database.local(tmp_path / "d1.sqlite")
        await database.connect()
        try:
            await apply_migrations(database)
            await database.execute(
                "INSERT INTO restaurants (id, name, status, created_at, updated_at) "
                "VALUES ('r', 'R', 'open', 't', 't')"
            )
            await database.execute(
                "INSERT INTO catalog_releases (id, scope_id, version, status, created_at) "
                "VALUES ('rel', 'global', 1, 'published', 't')"
            )
            await database.execute(
                "INSERT INTO catalog_products (release_id, product_id, name, status, updated_at) "
                "VALUES ('rel', 'p', 'P', 'active', 't')"
            )
            insert = (
                "INSERT INTO restaurant_menu_entries (restaurant_id, release_id, "
                "product_id, variant_id, price_amount, currency, updated_at) "
                "VALUES ('r', 'rel', 'p', ?, ?, 'USD', 't')"
            )
            await database.execute(insert, "ok", "10.89")
            for bad in ("10.8", "abc", "-1.00", "1.2.30"):
                with pytest.raises(DatabaseUnavailableError):
                    await database.execute(insert, f"v-{bad}", bad)
            with pytest.raises(DatabaseUnavailableError):
                await database.execute(
                    "UPDATE restaurants SET service_modes_json = '{}' WHERE id = 'r'"
                )
            with pytest.raises(DatabaseUnavailableError):
                await database.execute(
                    "UPDATE catalog_releases SET status = 'live' WHERE id = 'rel'"
                )
        finally:
            await database.close()

    _run(scenario())


def test_order_money_tax_rates_and_audit_defaults_are_checked(tmp_path) -> None:
    """Migration 0005: triggers on orders and restaurant_ordering, audit columns."""

    async def scenario() -> None:
        database = D1Database.local(tmp_path / "d1.sqlite")
        await database.connect()
        try:
            await apply_migrations(database)
            await database.execute(
                "INSERT INTO restaurants (id, name, status, created_at, updated_at) "
                "VALUES ('r', 'R', 'open', 't', 't')"
            )
            settings = (
                "INSERT INTO restaurant_ordering (restaurant_id, accepts_orders, "
                "tax_rate_percent, prep_minutes, hours_json, updated_at) "
                "VALUES ('r', 1, ?, 20, '[]', 't') "
                "ON CONFLICT (restaurant_id) DO UPDATE SET "
                "tax_rate_percent = excluded.tax_rate_percent"
            )
            for good in ("8", "8.875", "10.5", "0"):
                await database.execute(settings, good)
            for bad in (".", "1.", "1.2.3", "123", "8.12345", "", "8,5"):
                with pytest.raises(DatabaseUnavailableError):
                    await database.execute(settings, bad)

            order = (
                "INSERT INTO orders (id, number, idempotency_key, restaurant_id, "
                "restaurant_json, fulfillment_mode, status, contact_name, contact_phone, "
                "ready_at, is_asap, include_utensils, items_json, currency, subtotal, "
                "tax_rate_percent, tax, total, created_at, updated_at) "
                "VALUES (?, 'N1', ?, 'r', '{}', 'pickup', 'received', 'Sam', '555', "
                "0, 1, 0, '[]', 'USD', ?, ?, ?, ?, 0, 0)"
            )
            good = ("21.78", "8.875", "1.93", "23.71")
            await database.execute(order, "o" * 20, "k" * 16, *good)
            for index, bad in enumerate(
                [
                    ("21.7", "8.875", "1.93", "23.71"),
                    ("21.78", "8.875", "1.9", "23.71"),
                    ("21.78", "8.875", "1.93", "-23.71"),
                    ("21.78", "1.2.3", "1.93", "23.71"),
                ]
            ):
                with pytest.raises(DatabaseUnavailableError):
                    await database.execute(order, f"{index}" * 20, f"{index}" * 16, *bad)
            with pytest.raises(DatabaseUnavailableError):
                await database.execute(
                    "UPDATE orders SET total = '23.7' WHERE id = ?", "o" * 20
                )
            # Status changes do not touch money and are unaffected.
            await database.execute(
                "UPDATE orders SET status = 'ready' WHERE id = ?", "o" * 20
            )

            await database.execute(
                "INSERT INTO audit_events (id, occurred_at, actor_type, action) "
                "VALUES ('a', 't', 'system', 'x')"
            )
            row = await database.fetch_one(
                "SELECT outcome, subject_customer_id FROM audit_events WHERE id = 'a'"
            )
            assert row == {"outcome": "succeeded", "subject_customer_id": None}
            with pytest.raises(DatabaseUnavailableError):
                await database.execute(
                    "INSERT INTO audit_events (id, occurred_at, actor_type, action, "
                    "outcome) VALUES ('b', 't', 'system', 'x', 'maybe')"
                )
        finally:
            await database.close()

    _run(scenario())


def test_split_sql_handles_comments_and_semicolons_in_strings() -> None:
    statements = split_sql(
        "-- heading\nCREATE TABLE t (x TEXT DEFAULT 'a;b');\n\n"
        "-- another\nINSERT INTO t VALUES ('c;d');\n"
    )
    assert statements == [
        "CREATE TABLE t (x TEXT DEFAULT 'a;b')",
        "INSERT INTO t VALUES ('c;d')",
    ]
    with pytest.raises(ValueError):
        split_sql("CREATE TABLE t (x TEXT")


def test_repository_migration_files_are_loadable() -> None:
    migrations = load_migrations()
    assert [m.name for m in migrations][0] == "0001_phase1_catalog.sql"
    # D1 rejects transaction statements. A trigger body's BEGIN ... END is not one.
    for migration in migrations:
        for statement in migration.statements:
            words = statement.upper().split()
            if words[:2] == ["CREATE", "TRIGGER"]:
                continue
            assert "BEGIN" not in words and "COMMIT" not in words, migration.name


# --- Remote HTTP mode ------------------------------------------------------


def _remote_settings() -> Settings:
    return Settings(
        _env_file=None,
        d1_mode="remote",
        d1_account_id="acct",
        d1_database_id="db-id",
        d1_api_token="secret-token",
    )


def test_remote_query_posts_parameterized_sql_with_bearer_token() -> None:
    seen: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(
            200,
            json={
                "success": True,
                "errors": [],
                "result": [{"success": True, "results": [{"id": "7th-ave"}]}],
            },
        )

    async def scenario():
        database = D1Database.from_settings(
            _remote_settings(), transport=httpx.MockTransport(handler)
        )
        await database.connect()
        try:
            return await database.fetch_all(
                "SELECT id FROM restaurants WHERE id = ? LIMIT ?", "7th-ave", 5
            )
        finally:
            await database.close()

    rows = _run(scenario())

    assert rows == [{"id": "7th-ave"}]
    request = seen[0]
    assert request.url.path == "/client/v4/accounts/acct/d1/database/db-id/query"
    assert request.headers["Authorization"] == "Bearer secret-token"
    assert json.loads(request.content) == {
        "sql": "SELECT id FROM restaurants WHERE id = ? LIMIT ?",
        "params": ["7th-ave", 5],
    }


@pytest.mark.parametrize(
    "response",
    [
        httpx.Response(
            401, json={"success": False, "errors": [{"message": "Authentication error"}]}
        ),
        httpx.Response(200, json={"success": False, "errors": [{"message": "SQL error"}]}),
        httpx.Response(502, text="<html>bad gateway</html>"),
    ],
)
def test_remote_failures_become_database_unavailable(response) -> None:
    async def scenario() -> None:
        database = D1Database.from_settings(
            _remote_settings(),
            transport=httpx.MockTransport(lambda request: response),
        )
        await database.connect()
        try:
            await database.ping()
        finally:
            await database.close()

    with pytest.raises(DatabaseUnavailableError) as error:
        _run(scenario())
    assert "secret-token" not in str(error.value)


def test_remote_network_error_becomes_database_unavailable() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("boom", request=request)

    async def scenario() -> None:
        database = D1Database.from_settings(
            _remote_settings(), transport=httpx.MockTransport(handler)
        )
        await database.connect()
        try:
            await database.run_batch([Statement("SELECT 1")])
        finally:
            await database.close()

    with pytest.raises(DatabaseUnavailableError):
        _run(scenario())


def test_local_file_is_created_with_parent_directory(tmp_path) -> None:
    path = tmp_path / "a" / "b" / "d1.sqlite"

    async def scenario() -> None:
        database = D1Database.local(path)
        await database.connect()
        await database.close()

    _run(scenario())
    assert path.exists()
    sqlite3.connect(path).close()


# --- Worker binding mode ---------------------------------------------------


class _FakePrepared:
    def __init__(self, binding: "_FakeBinding", sql: str) -> None:
        self.binding, self.sql, self.params = binding, sql, ()

    def bind(self, *params):
        self.params = params
        return self

    async def all(self):
        if self.binding.error:
            raise RuntimeError(self.binding.error)
        self.binding.queries.append((self.sql, self.params))
        return {"results": self.binding.rows, "success": True}


class _FakeBinding:
    """Mimics a D1 binding as wrapped by the Workers Python SDK."""

    def __init__(self, rows=None, error: str | None = None) -> None:
        self.rows, self.error = rows or [], error
        self.queries: list = []
        self.batches: list = []

    def prepare(self, sql: str) -> _FakePrepared:
        return _FakePrepared(self, sql)

    async def batch(self, statements) -> None:
        if self.error:
            raise RuntimeError(self.error)
        self.batches.append([(s.sql, s.params) for s in statements])


def test_binding_mode_queries_and_batches_atomically() -> None:
    binding = _FakeBinding(rows=[{"id": "a", "value": None}])
    database = D1Database.from_binding(binding)

    async def scenario() -> None:
        await database.connect()
        await database.ping()
        assert await database.fetch_one("SELECT ?", "x") == {"id": "a", "value": None}
        await database.run_batch([Statement("A ?", (1,)), Statement("B")])
        await database.run_batch([])
        await database.close()

    _run(scenario())
    assert binding.queries == [("SELECT 1 AS ok", ()), ("SELECT ?", ("x",))]
    # One batch call, because only a single D1 batch is atomic.
    assert binding.batches == [[("A ?", (1,)), ("B", ())]]


def test_binding_mode_maps_failures_to_database_unavailable() -> None:
    database = D1Database.from_binding(_FakeBinding(error="D1_ERROR"))
    with pytest.raises(DatabaseUnavailableError):
        _run(database.ping())
    with pytest.raises(DatabaseUnavailableError):
        _run(database.run_batch([Statement("A")]))
