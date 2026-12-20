"""Statements for the append-only audit trail.

Returning a statement, rather than writing it, lets a repository commit the
event in the same atomic batch as the change it describes.
"""

from __future__ import annotations

from datetime import datetime, timezone
import json
from typing import Any, Literal
import uuid

from app.core.request_context import get_request_id
from app.db.d1 import Statement

AuditOutcome = Literal["succeeded", "failed", "denied"]


def audit_statement(
    action: str,
    *,
    actor_id: str | None,
    resource_type: str | None = None,
    resource_id: str | None = None,
    subject_customer_id: str | None = None,
    outcome: AuditOutcome = "succeeded",
    summary: dict[str, Any] | None = None,
    event_id: str | None = None,
    condition: Statement | None = None,
) -> Statement:
    """Build an audit insert. Never put secrets or personal data in `summary`.

    `subject_customer_id` is the customer the event concerns, if any (for
    example the owner of an order), so support can find their history.

    With `condition` (an SQL expression and its parameters), the event is
    written only when the expression is true, for example `changes() = 1`
    right after a guarded update. Later statements in the batch can then
    depend on the event (`EXISTS (SELECT 1 FROM audit_events WHERE id = ?)`),
    and the caller learns whether the change happened by looking it up.
    """

    columns = (
        "INSERT INTO audit_events (id, occurred_at, actor_type, actor_id, action, "
        "resource_type, resource_id, subject_customer_id, outcome, request_id, "
        "summary_json) "
    )
    placeholders = "?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?"
    if condition is None:
        sql = f"{columns}VALUES ({placeholders})"
        extra: tuple[Any, ...] = ()
    else:
        sql = f"{columns}SELECT {placeholders} WHERE {condition.sql}"
        extra = condition.params
    return Statement(
        sql,
        (
            event_id or uuid.uuid4().hex,
            datetime.now(timezone.utc).isoformat(),
            "staff" if actor_id else "system",
            actor_id,
            action,
            resource_type,
            resource_id,
            subject_customer_id,
            outcome,
            get_request_id(),
            json.dumps(summary or {}, separators=(",", ":")),
            *extra,
        ),
    )
