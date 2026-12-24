"""CMS activity log: who changed what, newest first. Admins only."""

from __future__ import annotations

import json
from typing import Any

from fastapi import APIRouter, Depends, Query, Request, Response, status
from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

from app.api.errors import ErrorResponse
from app.db.dependencies import get_d1_database
from app.features.staff.dependencies import require_role
from app.features.staff.models import StaffUser

PAGE_SIZE = 50


class _ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class ActivityItem(_ApiModel):
    id: str
    occurred_at: str
    # None for the system, or for an account that no longer exists.
    actor_name: str | None
    action: str
    resource_type: str | None
    resource_id: str | None
    resource_name: str | None
    summary: dict[str, Any]


class ActivityResponse(_ApiModel):
    items: list[ActivityItem]
    next_before: str | None


router = APIRouter(prefix="/cms/activity", tags=["cms"])


@router.get(
    "",
    response_model=ActivityResponse,
    summary="Changes made in the CMS, newest first",
    responses={
        status.HTTP_401_UNAUTHORIZED: {"model": ErrorResponse},
        status.HTTP_403_FORBIDDEN: {"model": ErrorResponse},
    },
)
async def list_activity(
    request: Request,
    response: Response,
    before: str | None = Query(
        default=None, max_length=64, description="`nextBefore` of the previous page"
    ),
    sign_ins: bool = Query(default=False, alias="signIns"),
    _: StaffUser = Depends(require_role("admin")),
) -> ActivityResponse:
    response.headers["Cache-Control"] = "no-store"
    # The cursor is an event ID, so events in the same instant are not skipped.
    rows = await get_d1_database(request).fetch_all(
        "SELECT e.id, e.occurred_at, e.action, e.resource_type, e.resource_id, "
        "e.summary_json, u.display_name AS actor_name, "
        "CASE e.resource_type "
        "WHEN 'restaurant' THEN (SELECT name FROM restaurants WHERE id = e.resource_id) "
        "WHEN 'staff_user' THEN "
        "(SELECT display_name FROM staff_users WHERE id = e.resource_id) "
        "WHEN 'product' THEN (SELECT p.name FROM catalog_products p "
        "JOIN catalog_releases r ON r.id = p.release_id "
        "WHERE p.product_id = e.resource_id ORDER BY r.version DESC LIMIT 1) "
        "END AS resource_name "
        "FROM audit_events e LEFT JOIN staff_users u ON u.id = e.actor_id "
        "WHERE (? OR e.action <> 'staff.signed_in') AND (? IS NULL OR "
        "(e.occurred_at, e.id) < "
        "(SELECT b.occurred_at, b.id FROM audit_events b WHERE b.id = ?)) "
        "ORDER BY e.occurred_at DESC, e.id DESC LIMIT ?",
        int(sign_ins),
        before,
        before,
        PAGE_SIZE + 1,
    )
    page = rows[:PAGE_SIZE]
    return ActivityResponse(
        items=[
            ActivityItem(
                **{key: row[key] for key in ActivityItem.model_fields if key != "summary"},
                summary=json.loads(row["summary_json"]),
            )
            for row in page
        ],
        next_before=page[-1]["id"] if len(rows) > PAGE_SIZE else None,
    )
