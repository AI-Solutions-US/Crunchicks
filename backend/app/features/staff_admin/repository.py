from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
import uuid

from app.core.audit import audit_statement
from app.db.d1 import D1Database, Row, Statement

_COLUMNS = (
    "u.id, u.email, u.display_name, u.role, u.status, u.created_at, u.updated_at, "
    "(SELECT MAX(occurred_at) FROM audit_events a "
    "WHERE a.actor_id = u.id AND a.action = 'staff.signed_in') AS last_signed_in_at"
)
_COMMITTED = "EXISTS (SELECT 1 FROM audit_events WHERE id = ?)"


class D1StaffAdminRepository:
    """Staff account writes. Each is one atomic batch with its audit event.

    The event is written only when the account row changed, and the remaining
    statements only when the event exists. So a refused change writes nothing.
    """

    def __init__(self, database: D1Database) -> None:
        self._database = database

    async def list_accounts(self) -> list[Row]:
        return await self._database.fetch_all(
            f"SELECT {_COLUMNS} FROM staff_users u "
            "ORDER BY u.status, u.display_name COLLATE NOCASE, u.id"
        )

    async def get_account(self, user_id: str) -> Row | None:
        return await self._database.fetch_one(
            f"SELECT {_COLUMNS} FROM staff_users u WHERE u.id = ?", user_id
        )

    async def create(
        self, *, email: str, display_name: str, role: str, password_hash: str, actor_id: str
    ) -> str | None:
        """The new account's ID, or None when the email is taken."""

        user_id, now = uuid.uuid4().hex, _now()
        saved = await self._save(
            Statement(
                "INSERT INTO staff_users (id, email, display_name, role, status, "
                "password_hash, created_at, updated_at) "
                "VALUES (?, ?, ?, ?, 'active', ?, ?, ?) ON CONFLICT (email) DO NOTHING",
                (user_id, email, display_name, role, password_hash, now, now),
            ),
            action="staff.created",
            user_id=user_id,
            actor_id=actor_id,
            summary={"role": role},
        )
        return user_id if saved else None

    async def update(
        self,
        user_id: str,
        *,
        display_name: str,
        role: str,
        status: str,
        seen_updated_at: str,
        summary: dict[str, Any],
        actor_id: str,
    ) -> bool:
        """False when the account changed meanwhile or no active admin would remain."""

        return await self._save(
            Statement(
                "UPDATE staff_users SET display_name = ?, role = ?, status = ?, "
                "updated_at = ? WHERE id = ? AND updated_at = ? AND ("
                "(? = 'admin' AND ? = 'active') OR EXISTS (SELECT 1 FROM staff_users o "
                "WHERE o.id <> ? AND o.role = 'admin' AND o.status = 'active'))",
                (
                    display_name, role, status, _now(), user_id, seen_updated_at,
                    role, status, user_id,
                ),
            ),
            action="staff.updated",
            user_id=user_id,
            actor_id=actor_id,
            summary=summary,
            end_sessions=status == "disabled",
        )

    async def reset_password(
        self, user_id: str, *, email: str, password_hash: str, actor_id: str
    ) -> bool:
        """Set a new password, sign the account out, and lift its sign-in lock."""

        return await self._save(
            Statement(
                "UPDATE staff_users SET password_hash = ?, updated_at = ? WHERE id = ?",
                (password_hash, _now(), user_id),
            ),
            action="staff.password_reset",
            user_id=user_id,
            actor_id=actor_id,
            end_sessions=True,
            unlock_email=email,
        )

    async def _save(
        self,
        change: Statement,
        *,
        action: str,
        user_id: str,
        actor_id: str,
        summary: dict[str, Any] | None = None,
        end_sessions: bool = False,
        unlock_email: str | None = None,
    ) -> bool:
        event_id = uuid.uuid4().hex
        statements = [
            change,
            audit_statement(
                action,
                actor_id=actor_id,
                resource_type="staff_user",
                resource_id=user_id,
                summary=summary,
                event_id=event_id,
                condition=Statement("changes() = 1"),
            ),
        ]
        if end_sessions:
            statements.append(
                Statement(
                    f"DELETE FROM staff_sessions WHERE user_id = ? AND {_COMMITTED}",
                    (user_id, event_id),
                )
            )
        if unlock_email is not None:
            # Compared by prefix, not LIKE: an email may contain "_" or "%".
            prefix = f"account:{unlock_email}|"
            statements.append(
                Statement(
                    "DELETE FROM staff_login_failures "
                    f"WHERE substr(throttle_key, 1, ?) = ? AND {_COMMITTED}",
                    (len(prefix), prefix, event_id),
                )
            )
        await self._database.run_batch(statements)
        return (
            await self._database.fetch_one(
                "SELECT 1 AS saved FROM audit_events WHERE id = ?", event_id
            )
            is not None
        )


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()
