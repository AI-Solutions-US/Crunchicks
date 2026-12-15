"""Statements for the append-only audit trail.

Returning a statement, rather than writing it, lets a repository commit the
event in the same atomic batch as the change it describes.
"""

from __future__ import annotations

from datetime import datetime, timezone
import json
from typing import Any
import uuid

from app.core.request_context import get_request_id
from app.db.d1 import Statement


def audit_statement(
    action: str,
    *,
    actor_id: str | None,
    resource_type: str | None = None,
    resource_id: str | None = None,
    summary: dict[str, Any] | None = None,
) -> Statement:
    """Build an audit insert. Never put secrets or personal data in `summary`."""

    return Statement(
        "INSERT INTO audit_events (id, occurred_at, actor_type, actor_id, action, "
        "resource_type, resource_id, request_id, summary_json) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (
            uuid.uuid4().hex,
            datetime.now(timezone.utc).isoformat(),
            "staff" if actor_id else "system",
            actor_id,
            action,
            resource_type,
            resource_id,
            get_request_id(),
            json.dumps(summary or {}, separators=(",", ":")),
        ),
    )
