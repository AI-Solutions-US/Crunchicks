"""Earlier menus, kept by each import, and restoring one. Admins only."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Request, Response, status
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.api.errors import ErrorResponse
from app.core.audit import audit_statement
from app.core.errors import ApplicationError
from app.db.d1 import D1Database, Row, Statement
from app.db.dependencies import get_d1_database
from app.features.catalog_import.rules import SCOPE_ID
from app.features.staff.dependencies import require_role
from app.features.staff.models import StaffUser

MAX_VERSIONS = 20
_COMMITTED = "EXISTS (SELECT 1 FROM audit_events WHERE id = ?)"


class MenuVersionNotFoundError(ApplicationError):
    status_code = 404
    code = "menu_version_not_found"
    message = "This menu version does not exist."


class MenuVersionConflictError(ApplicationError):
    status_code = 409
    code = "edit_conflict"
    message = "The menu was replaced meanwhile. Reload and try again."


class _ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class MenuVersion(_ApiModel):
    id: str
    version: int
    current: bool
    created_at: str
    products: int
    restaurants_without_prices: list[str] = Field(
        description="Restaurants that would have an empty menu in this version."
    )


class MenuVersionsResponse(_ApiModel):
    items: list[MenuVersion]


class MenuRestoreRequest(_ApiModel):
    current_release_id: str = Field(max_length=200)


router = APIRouter(
    prefix="/cms/menu-versions",
    tags=["cms"],
    responses={
        code: {"model": ErrorResponse}
        for code in (
            status.HTTP_401_UNAUTHORIZED,
            status.HTTP_403_FORBIDDEN,
            status.HTTP_404_NOT_FOUND,
            status.HTTP_409_CONFLICT,
        )
    },
)
admin = require_role("admin")


async def _versions(database: D1Database) -> MenuVersionsResponse:
    releases = await database.fetch_all(
        "SELECT r.id, r.version, r.status, r.created_at, "
        "(SELECT COUNT(*) FROM catalog_products p WHERE p.release_id = r.id "
        "AND p.status = 'active') AS products "
        "FROM catalog_releases r WHERE r.scope_id = ? AND r.status <> 'draft' "
        "ORDER BY r.version DESC LIMIT ?",
        SCOPE_ID,
        MAX_VERSIONS,
    )
    names = {
        row["id"]: row["name"]
        for row in await database.fetch_all("SELECT id, name FROM restaurants ORDER BY name")
    }
    priced = {
        (row["release_id"], row["restaurant_id"])
        for row in await database.fetch_all(
            "SELECT DISTINCT release_id, restaurant_id FROM restaurant_menu_entries"
        )
    }

    def build(row: Row) -> MenuVersion:
        return MenuVersion(
            id=row["id"],
            version=row["version"],
            current=row["status"] == "published",
            created_at=row["created_at"],
            products=row["products"],
            restaurants_without_prices=[
                name for key, name in names.items() if (row["id"], key) not in priced
            ],
        )

    return MenuVersionsResponse(items=[build(row) for row in releases])


@router.get("", response_model=MenuVersionsResponse, summary="Current and earlier menus")
async def list_menu_versions(
    request: Request, response: Response, _: StaffUser = Depends(admin)
) -> MenuVersionsResponse:
    response.headers["Cache-Control"] = "no-store"
    return await _versions(get_d1_database(request))


@router.post(
    "/{release_id}/restore",
    response_model=MenuVersionsResponse,
    summary="Make an earlier menu live in every restaurant",
)
async def restore_menu_version(
    release_id: str,
    body: MenuRestoreRequest,
    request: Request,
    response: Response,
    user: StaffUser = Depends(admin),
) -> MenuVersionsResponse:
    response.headers["Cache-Control"] = "no-store"
    database = get_d1_database(request)
    if not await database.fetch_one(
        "SELECT 1 AS found FROM catalog_releases "
        "WHERE id = ? AND scope_id = ? AND status <> 'draft'",
        release_id,
        SCOPE_ID,
    ):
        raise MenuVersionNotFoundError

    event_id = uuid.uuid4().hex
    await database.run_batch(
        [
            # Only if the menu the admin saw is still the live one.
            Statement(
                "UPDATE catalog_releases SET status = 'published' "
                "WHERE id = ? AND status = 'retired' AND EXISTS "
                "(SELECT 1 FROM catalog_releases c WHERE c.id = ? AND c.scope_id = ? "
                "AND c.status = 'published')",
                (release_id, body.current_release_id, SCOPE_ID),
            ),
            audit_statement(
                "catalog.restored",
                actor_id=user.id,
                resource_type="catalog_release",
                resource_id=release_id,
                summary={"replaced": body.current_release_id},
                event_id=event_id,
                condition=Statement("changes() = 1"),
            ),
            Statement(
                "UPDATE catalog_releases SET status = 'retired' WHERE scope_id = ? "
                f"AND status = 'published' AND id <> ? AND {_COMMITTED}",
                (SCOPE_ID, release_id, event_id),
            ),
            Statement(
                "UPDATE restaurant_catalogs SET active_release_id = ?, "
                f"updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE {_COMMITTED}",
                (release_id, event_id),
            ),
            # Prices keep a copy of pickup/delivery, which may have changed since.
            Statement(
                "UPDATE restaurant_menu_entries SET fulfillment_modes_json = "
                "(SELECT service_modes_json FROM restaurants r WHERE r.id = restaurant_id) "
                f"WHERE release_id = ? AND {_COMMITTED}",
                (release_id, event_id),
            ),
        ]
    )
    if not await database.fetch_one(
        "SELECT 1 AS saved FROM audit_events WHERE id = ?", event_id
    ):
        raise MenuVersionConflictError
    return await _versions(database)
