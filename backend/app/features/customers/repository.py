from __future__ import annotations

from datetime import datetime, timezone

from app.db.d1 import D1Database, Row, Statement
from app.features.customers.models import Customer, CustomerCredentials

_COLUMNS = "id, email, first_name, last_name, phone"


class D1CustomerRepository:
    """Cloudflare D1 adapter for customer accounts and sessions."""

    def __init__(self, database: D1Database) -> None:
        self._database = database

    async def count_attempts(self, key: str, since: int) -> int:
        row = await self._database.fetch_one(
            "SELECT COUNT(*) AS total FROM customer_auth_attempts "
            "WHERE throttle_key = ? AND attempted_at > ?",
            key,
            since,
        )
        return int(row["total"]) if row else 0

    async def record_attempts(self, keys: list[str], now: int) -> None:
        await self._database.run_batch(
            [
                Statement(
                    "INSERT INTO customer_auth_attempts (throttle_key, attempted_at) "
                    "VALUES (?, ?)",
                    (key, now),
                )
                for key in keys
            ]
        )

    async def create(self, customer: Customer, password_hash: str) -> bool:
        now = _now()
        # One statement decides who gets an email, even for simultaneous requests.
        row = await self._database.fetch_one(
            f"INSERT INTO customers ({_COLUMNS}, password_hash, created_at, updated_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (email) DO NOTHING RETURNING id",
            customer.id,
            customer.email,
            customer.first_name,
            customer.last_name,
            customer.phone,
            password_hash,
            now,
            now,
        )
        return row is not None

    async def find_credentials(self, email: str) -> CustomerCredentials | None:
        row = await self._database.fetch_one(
            f"SELECT {_COLUMNS}, status, password_hash FROM customers WHERE email = ?",
            email,
        )
        if row is None:
            return None
        return CustomerCredentials(
            customer=_to_customer(row),
            password_hash=row["password_hash"],
            active=row["status"] == "active",
        )

    async def create_session(
        self,
        customer_id: str,
        *,
        token_hash: str,
        now: int,
        expires_at: int,
        clear_attempts: str | None,
        purge_attempts_before: int,
    ) -> None:
        await self._database.run_batch(
            [
                Statement(
                    "INSERT INTO customer_sessions "
                    "(token_hash, customer_id, created_at, expires_at) "
                    "VALUES (?, ?, ?, ?)",
                    (token_hash, customer_id, now, expires_at),
                ),
                # Sign-in is the natural time to drop what can no longer matter.
                Statement("DELETE FROM customer_sessions WHERE expires_at <= ?", (now,)),
                Statement(
                    "DELETE FROM customer_auth_attempts "
                    "WHERE throttle_key = ? OR attempted_at <= ?",
                    (clear_attempts, purge_attempts_before),
                ),
            ]
        )

    async def find_session(self, token_hash: str, now: int) -> Customer | None:
        row = await self._database.fetch_one(
            "SELECT c.id, c.email, c.first_name, c.last_name, c.phone "
            "FROM customer_sessions s JOIN customers c ON c.id = s.customer_id "
            "WHERE s.token_hash = ? AND s.expires_at > ? AND c.status = 'active'",
            token_hash,
            now,
        )
        return _to_customer(row) if row is not None else None

    async def delete_session(self, token_hash: str) -> None:
        await self._database.execute(
            "DELETE FROM customer_sessions WHERE token_hash = ?", token_hash
        )

    async def update_profile(self, customer: Customer) -> None:
        await self._database.execute(
            "UPDATE customers SET first_name = ?, last_name = ?, phone = ?, "
            "updated_at = ? WHERE id = ?",
            customer.first_name,
            customer.last_name,
            customer.phone,
            _now(),
            customer.id,
        )

    async def change_password(
        self, customer_id: str, *, password_hash: str, keep_token_hash: str
    ) -> None:
        await self._database.run_batch(
            [
                Statement(
                    "UPDATE customers SET password_hash = ?, updated_at = ? WHERE id = ?",
                    (password_hash, _now(), customer_id),
                ),
                Statement(
                    "DELETE FROM customer_sessions "
                    "WHERE customer_id = ? AND token_hash <> ?",
                    (customer_id, keep_token_hash),
                ),
            ]
        )


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _to_customer(row: Row) -> Customer:
    return Customer(
        id=row["id"],
        email=row["email"],
        first_name=row["first_name"],
        last_name=row["last_name"],
        phone=row["phone"],
    )
