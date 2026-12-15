"""Cloudflare D1 database adapter.

D1 is SQLite-based, so the application issues the same parameterized SQL in
every supported mode:

``local``
    A SQLite file on disk. Used for local development, Compose, and tests. It
    runs the same migrations in ``backend/migrations`` that wrangler applies to
    D1, so the schema and queries stay D1-compatible.

``remote``
    The Cloudflare D1 HTTP query API
    (``POST /accounts/{account_id}/d1/database/{database_id}/query``),
    authenticated with an API token. This is how a FastAPI process running
    outside a Cloudflare Worker reaches the real D1 database.

``binding``
    The native D1 binding of a Cloudflare Python Worker. This is how the
    deployed API reaches D1; it needs no API token. See ``worker/entry.py``.

``sqlite3`` and ``httpx`` are imported by the modes that use them, because
neither is needed (or necessarily available) inside a Worker.

Feature repositories depend on :class:`D1Database` query methods. Services must
not build SQL; they depend on feature-owned repository ports.
"""

from __future__ import annotations

import asyncio
from collections.abc import Sequence
from dataclasses import dataclass, field
import logging
from pathlib import Path
from typing import TYPE_CHECKING, Any, Protocol

from app.core.config import Settings
from app.db.errors import DatabaseUnavailableError

if TYPE_CHECKING:
    import sqlite3

    import httpx

logger = logging.getLogger(__name__)

SqlValue = str | int | float | None
Row = dict[str, Any]


@dataclass(frozen=True)
class Statement:
    """One parameterized SQL statement."""

    sql: str
    params: tuple[SqlValue, ...] = field(default_factory=tuple)


class _Backend(Protocol):
    async def open(self) -> None: ...

    async def query(self, statement: Statement) -> list[Row]: ...

    async def run_batch(self, statements: Sequence[Statement]) -> None: ...

    async def close(self) -> None: ...


class _SqliteBackend:
    """SQLite file backend with D1-compatible behavior (foreign keys on)."""

    def __init__(self, path: Path) -> None:
        self._path = path
        self._connection: sqlite3.Connection | None = None
        self._lock = asyncio.Lock()

    async def open(self) -> None:
        if self._connection is not None:
            return
        import sqlite3

        if str(self._path) != ":memory:":
            self._path.parent.mkdir(parents=True, exist_ok=True)
        connection = sqlite3.connect(
            self._path,
            check_same_thread=False,
            isolation_level=None,  # explicit transactions only
        )
        connection.row_factory = sqlite3.Row
        # D1 enforces foreign keys; match that locally.
        connection.execute("PRAGMA foreign_keys = ON")
        self._connection = connection

    def _require(self) -> sqlite3.Connection:
        if self._connection is None:
            raise DatabaseUnavailableError("D1 database is not connected")
        return self._connection

    async def query(self, statement: Statement) -> list[Row]:
        import sqlite3

        connection = self._require()

        def run() -> list[Row]:
            cursor = connection.execute(statement.sql, statement.params)
            return [dict(row) for row in cursor.fetchall()]

        async with self._lock:
            try:
                return await asyncio.to_thread(run)
            except sqlite3.Error as exc:
                raise DatabaseUnavailableError(str(exc)) from exc

    async def run_batch(self, statements: Sequence[Statement]) -> None:
        import sqlite3

        connection = self._require()

        def run() -> None:
            connection.execute("BEGIN")
            try:
                for statement in statements:
                    connection.execute(statement.sql, statement.params)
            except BaseException:
                connection.execute("ROLLBACK")
                raise
            connection.execute("COMMIT")

        async with self._lock:
            try:
                await asyncio.to_thread(run)
            except sqlite3.Error as exc:
                raise DatabaseUnavailableError(str(exc)) from exc

    async def close(self) -> None:
        if self._connection is not None:
            self._connection.close()
            self._connection = None


class _HttpBackend:
    """Cloudflare D1 HTTP query API backend."""

    def __init__(
        self,
        *,
        base_url: str,
        account_id: str,
        database_id: str,
        api_token: str,
        timeout_seconds: float,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._url = (
            f"{base_url.rstrip('/')}/accounts/{account_id}"
            f"/d1/database/{database_id}/query"
        )
        self._api_token = api_token
        self._timeout = timeout_seconds
        self._transport = transport
        self._client: httpx.AsyncClient | None = None

    async def open(self) -> None:
        if self._client is None:
            import httpx

            self._client = httpx.AsyncClient(
                timeout=self._timeout,
                transport=self._transport,
                headers={"Authorization": f"Bearer {self._api_token}"},
            )

    async def query(self, statement: Statement) -> list[Row]:
        if self._client is None:
            raise DatabaseUnavailableError("D1 database is not connected")
        import httpx

        try:
            response = await self._client.post(
                self._url,
                json={"sql": statement.sql, "params": list(statement.params)},
            )
        except httpx.HTTPError as exc:
            logger.warning("D1 HTTP request failed: %s", type(exc).__name__)
            raise DatabaseUnavailableError("D1 HTTP request failed") from exc

        try:
            payload = response.json()
        except ValueError as exc:
            raise DatabaseUnavailableError(
                f"D1 returned a non-JSON response (HTTP {response.status_code})"
            ) from exc

        if response.status_code >= 400 or not payload.get("success", False):
            messages = "; ".join(
                str(error.get("message", error))
                for error in payload.get("errors") or []
                if isinstance(error, dict)
            )
            logger.warning(
                "D1 query rejected: HTTP %s %s", response.status_code, messages
            )
            raise DatabaseUnavailableError(
                f"D1 query failed (HTTP {response.status_code}): {messages}"
            )

        results = payload.get("result") or []
        if not results:
            return []
        rows = results[0].get("results") or []
        return [dict(row) for row in rows]

    async def run_batch(self, statements: Sequence[Statement]) -> None:
        # The HTTP query API executes one statement per request here, so a
        # remote batch is sequential, not atomic. Callers that need an atomic
        # remote import use the wrangler SQL-file path instead.
        for statement in statements:
            await self.query(statement)

    async def close(self) -> None:
        if self._client is not None:
            await self._client.aclose()
            self._client = None


class _BindingBackend:
    """Native D1 binding backend for Cloudflare Python Workers.

    ``binding`` is the D1 binding as wrapped by the Workers Python SDK, which
    converts parameters (``None`` to ``null``) and result rows (to ``dict``).
    """

    def __init__(self, binding: Any) -> None:
        self._binding = binding

    async def open(self) -> None:
        return None

    def _prepare(self, statement: Statement) -> Any:
        prepared = self._binding.prepare(statement.sql)
        return prepared.bind(*statement.params) if statement.params else prepared

    async def query(self, statement: Statement) -> list[Row]:
        try:
            result = await self._prepare(statement).all()
        except Exception as exc:
            raise DatabaseUnavailableError(f"D1 query failed: {exc}") from exc
        return [dict(row) for row in result["results"] or []]

    async def run_batch(self, statements: Sequence[Statement]) -> None:
        """Run the statements as one atomic D1 batch."""

        if not statements:
            return
        try:
            await self._binding.batch(
                [self._prepare(statement) for statement in statements]
            )
        except Exception as exc:
            raise DatabaseUnavailableError(f"D1 batch failed: {exc}") from exc

    async def close(self) -> None:
        return None


class D1Database:
    """Application database lifecycle plus parameterized D1 queries."""

    def __init__(self, backend: _Backend, *, mode: str) -> None:
        self._backend = backend
        self.mode = mode

    @classmethod
    def from_settings(
        cls,
        settings: Settings,
        *,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> "D1Database":
        if settings.d1_mode == "remote":
            assert settings.d1_account_id and settings.d1_database_id
            assert settings.d1_api_token is not None
            return cls(
                _HttpBackend(
                    base_url=settings.d1_api_base_url,
                    account_id=settings.d1_account_id,
                    database_id=settings.d1_database_id,
                    api_token=settings.d1_api_token.get_secret_value(),
                    timeout_seconds=settings.d1_timeout_seconds,
                    transport=transport,
                ),
                mode="remote",
            )
        return cls.local(settings.d1_local_path)

    @classmethod
    def local(cls, path: Path | str) -> "D1Database":
        return cls(_SqliteBackend(Path(path)), mode="local")

    @classmethod
    def from_binding(cls, binding: Any) -> "D1Database":
        return cls(_BindingBackend(binding), mode="binding")

    async def connect(self) -> None:
        await self._backend.open()

    async def ping(self) -> None:
        await self._backend.query(Statement("SELECT 1 AS ok"))

    async def close(self) -> None:
        await self._backend.close()

    async def fetch_all(self, sql: str, *params: SqlValue) -> list[Row]:
        return await self._backend.query(Statement(sql, params))

    async def fetch_one(self, sql: str, *params: SqlValue) -> Row | None:
        rows = await self._backend.query(Statement(sql, params))
        return rows[0] if rows else None

    async def execute(self, sql: str, *params: SqlValue) -> None:
        await self._backend.query(Statement(sql, params))

    async def run_batch(self, statements: Sequence[Statement]) -> None:
        """Run statements in order; atomic in local and binding modes."""
        await self._backend.run_batch(statements)
