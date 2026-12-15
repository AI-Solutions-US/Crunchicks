from __future__ import annotations

from datetime import datetime, timezone

from app.core.audit import audit_statement
from app.db.d1 import D1Database, Row, Statement
from app.features.staff.models import StaffCredentials, StaffUser


class D1StaffRepository:
    """Cloudflare D1 adapter for CMS staff accounts and sessions."""

    def __init__(self, database: D1Database) -> None:
        self._database = database

    async def find_credentials(self, email: str) -> StaffCredentials | None:
        row = await self._database.fetch_one(
            "SELECT id, email, display_name, role, status, password_hash "
            "FROM staff_users WHERE email = ?",
            email,
        )
        if row is None:
            return None
        return StaffCredentials(
            user=_to_user(row),
            password_hash=row["password_hash"],
            active=row["status"] == "active",
        )

    async def count_failures(self, key: str, since: int) -> int:
        row = await self._database.fetch_one(
            "SELECT COUNT(*) AS total FROM staff_login_failures "
            "WHERE throttle_key = ? AND failed_at > ?",
            key,
            since,
        )
        return int(row["total"]) if row else 0

    async def record_failure(self, keys: list[str], now: int) -> None:
        await self._database.run_batch(
            [
                Statement(
                    "INSERT INTO staff_login_failures (throttle_key, failed_at) "
                    "VALUES (?, ?)",
                    (key, now),
                )
                for key in keys
            ]
        )

    async def create_session(
        self,
        user: StaffUser,
        *,
        token_hash: str,
        now: int,
        expires_at: int,
        clear_failures: str,
        purge_failures_before: int,
    ) -> None:
        await self._database.run_batch(
            [
                Statement(
                    "INSERT INTO staff_sessions "
                    "(token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
                    (token_hash, user.id, now, expires_at),
                ),
                # Sign-in is the natural time to drop what can no longer matter.
                Statement("DELETE FROM staff_sessions WHERE expires_at <= ?", (now,)),
                Statement(
                    "DELETE FROM staff_login_failures "
                    "WHERE throttle_key = ? OR failed_at <= ?",
                    (clear_failures, purge_failures_before),
                ),
                audit_statement("staff.signed_in", actor_id=user.id),
            ]
        )

    async def find_session(self, token_hash: str, now: int) -> StaffUser | None:
        row = await self._database.fetch_one(
            "SELECT u.id, u.email, u.display_name, u.role "
            "FROM staff_sessions s JOIN staff_users u ON u.id = s.user_id "
            "WHERE s.token_hash = ? AND s.expires_at > ? AND u.status = 'active'",
            token_hash,
            now,
        )
        return _to_user(row) if row is not None else None

    async def delete_session(self, token_hash: str) -> None:
        await self._database.execute(
            "DELETE FROM staff_sessions WHERE token_hash = ?", token_hash
        )

    async def change_password(
        self, user: StaffUser, *, password_hash: str, keep_token_hash: str
    ) -> None:
        await self._database.run_batch(
            [
                Statement(
                    "UPDATE staff_users SET password_hash = ?, updated_at = ? "
                    "WHERE id = ?",
                    (password_hash, datetime.now(timezone.utc).isoformat(), user.id),
                ),
                Statement(
                    "DELETE FROM staff_sessions WHERE user_id = ? AND token_hash <> ?",
                    (user.id, keep_token_hash),
                ),
                audit_statement("staff.password_changed", actor_id=user.id),
            ]
        )


def _to_user(row: Row) -> StaffUser:
    return StaffUser(
        id=row["id"],
        email=row["email"],
        display_name=row["display_name"],
        role=row["role"],
    )
