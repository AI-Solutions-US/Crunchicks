from __future__ import annotations

from dataclasses import asdict
import json
from typing import Any
import uuid

from app.core.audit import audit_statement
from app.db.d1 import D1Database, Row, Statement
from app.features.catalog_admin.repository import SCOPE_ID
from app.features.photos.models import Photo, PhotoFile, TargetType

_CURRENT_RELEASE = (
    "(SELECT id FROM catalog_releases WHERE scope_id = ? AND status = 'published' "
    "ORDER BY version DESC LIMIT 1)"
)


class D1PhotoRepository:
    def __init__(self, database: D1Database) -> None:
        self._database = database

    async def target_exists(self, target_type: TargetType, target_id: str) -> bool:
        if target_type == "product":
            sql = (
                "SELECT 1 AS found FROM catalog_products "
                f"WHERE release_id = {_CURRENT_RELEASE} AND product_id = ?"
            )
        else:
            sql = (
                "SELECT 1 AS found FROM catalog_releases, json_each(categories_json) "
                f"WHERE catalog_releases.id = {_CURRENT_RELEASE} "
                "AND json_extract(json_each.value, '$.id') = ?"
            )
        return await self._database.fetch_one(sql, SCOPE_ID, target_id) is not None

    async def list_photos(self) -> list[Photo]:
        rows = await self._database.fetch_all(
            "SELECT * FROM catalog_photos ORDER BY target_type, target_id"
        )
        return [_to_photo(row) for row in rows]

    async def get_photo(self, target_type: TargetType, target_id: str) -> Photo | None:
        row = await self._database.fetch_one(
            "SELECT * FROM catalog_photos WHERE target_type = ? AND target_id = ?",
            target_type,
            target_id,
        )
        return _to_photo(row) if row is not None else None

    async def save_photo(self, photo: Photo, *, replaces: str | None, actor_id: str) -> bool:
        """Add the photo, or replace exactly the one the admin was looking at."""

        files = json.dumps([asdict(file) for file in photo.files], separators=(",", ":"))
        if replaces is None:
            change = Statement(
                "INSERT INTO catalog_photos (target_type, target_id, photo_id, alt_text, "
                "files_json, created_at, updated_at, ai_made) VALUES (?, ?, ?, ?, ?, ?, ?, ?) "
                "ON CONFLICT (target_type, target_id) DO NOTHING",
                (
                    photo.target_type,
                    photo.target_id,
                    photo.photo_id,
                    photo.alt_text,
                    files,
                    photo.updated_at,
                    photo.updated_at,
                    int(photo.ai_made),
                ),
            )
        else:
            change = Statement(
                "UPDATE catalog_photos SET photo_id = ?, alt_text = ?, files_json = ?, "
                "created_at = ?, updated_at = ?, ai_made = ? "
                "WHERE target_type = ? AND target_id = ? AND photo_id = ?",
                (
                    photo.photo_id,
                    photo.alt_text,
                    files,
                    photo.updated_at,
                    photo.updated_at,
                    int(photo.ai_made),
                    photo.target_type,
                    photo.target_id,
                    replaces,
                ),
            )
        return await self._commit(
            change,
            "photo.added" if replaces is None else "photo.replaced",
            photo,
            actor_id,
            {"description": photo.alt_text, "aiMade": photo.ai_made},
        )

    async def set_alt_text(
        self, photo: Photo, alt_text: str, *, updated_at: str, actor_id: str
    ) -> bool:
        return await self._commit(
            Statement(
                "UPDATE catalog_photos SET alt_text = ?, updated_at = ? "
                "WHERE photo_id = ? AND updated_at = ?",
                (alt_text, updated_at, photo.photo_id, photo.updated_at),
            ),
            "photo.described",
            photo,
            actor_id,
            {"description": {"from": photo.alt_text, "to": alt_text}},
        )

    async def delete_photo(self, photo: Photo, *, actor_id: str) -> bool:
        return await self._commit(
            Statement("DELETE FROM catalog_photos WHERE photo_id = ?", (photo.photo_id,)),
            "photo.removed",
            photo,
            actor_id,
            {"description": photo.alt_text},
        )

    async def _commit(
        self,
        change: Statement,
        action: str,
        photo: Photo,
        actor_id: str,
        summary: dict[str, Any],
    ) -> bool:
        """Write the change and its audit event together, or neither."""

        event_id = uuid.uuid4().hex
        await self._database.run_batch(
            [
                change,
                audit_statement(
                    action,
                    actor_id=actor_id,
                    resource_type=photo.target_type,
                    resource_id=photo.target_id,
                    summary=summary,
                    event_id=event_id,
                    condition=Statement("changes() = 1"),
                ),
            ]
        )
        row = await self._database.fetch_one(
            "SELECT 1 AS saved FROM audit_events WHERE id = ?", event_id
        )
        return row is not None


def _to_photo(row: Row) -> Photo:
    return Photo(
        target_type=row["target_type"],
        target_id=row["target_id"],
        photo_id=row["photo_id"],
        alt_text=row["alt_text"],
        files=[PhotoFile(**file) for file in json.loads(row["files_json"])],
        updated_at=row["updated_at"],
        ai_made=bool(row["ai_made"]),
    )
