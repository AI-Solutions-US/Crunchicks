from __future__ import annotations

import base64
import binascii
from datetime import datetime, timezone
import uuid

from app.core.audit import audit_statement
from app.core.errors import ApplicationError
from app.db.d1 import D1Database, Statement
from app.features.photos.images import CONTENT_TYPES, inspect_image
from app.features.photos.service import InvalidPhotoError
from app.features.picture_maker.prompts import Subject, build_prompt
from app.pictures.ports import PictureMaker, PictureMakerError, PictureMakerUnavailableError

_ASKED = "picture.requested"
_TODAY = f"(SELECT COUNT(*) FROM audit_events WHERE occurred_at >= ? AND action = '{_ASKED}')"
SIZE = 1024
# The service takes guides smaller than 512 pixels.
MAX_GUIDE_EDGE = 511


class PictureLimitError(ApplicationError):
    status_code = 429
    code = "picture_limit_reached"
    message = "Today's limit for new pictures is reached. It starts again at midnight UTC."


class PictureMakerService:
    def __init__(self, database: D1Database, maker: PictureMaker | None, per_day: int) -> None:
        self._database = database
        self._maker = maker
        self._per_day = per_day

    @property
    def ready(self) -> bool:
        return self._maker is not None

    async def left_today(self) -> int:
        row = await self._database.fetch_one(f"SELECT {_TODAY} AS asked", _midnight())
        return max(0, self._per_day - int(row["asked"] if row else 0))

    async def make(
        self,
        subject: Subject,
        name: str,
        *,
        description: str,
        details: str,
        guide: str | None,
        best: bool,
        actor_id: str,
    ) -> tuple[bytes, str]:
        """A new picture and its content type. Nothing is stored: staff look at it first."""

        if self._maker is None:
            raise PictureMakerUnavailableError
        guides = [_guide(guide)] if guide is not None else []
        prompt = build_prompt(
            subject, name, description=description, details=details, guided=bool(guides)
        )
        await self._count(name, subject, best=best, actor_id=actor_id)
        data = await self._maker.make(prompt, width=SIZE, height=SIZE, guides=guides, best=best)
        info = inspect_image(data)
        if info is None:
            raise PictureMakerError
        return data, CONTENT_TYPES[info.extension]

    async def _count(self, name: str, subject: Subject, *, best: bool, actor_id: str) -> None:
        """Before asking, because a request that fails may cost money too."""

        event_id = uuid.uuid4().hex
        await self._database.run_batch(
            [
                audit_statement(
                    _ASKED,
                    actor_id=actor_id,
                    resource_type="picture",
                    summary={"name": name, "kind": subject, "bestQuality": best},
                    event_id=event_id,
                    condition=Statement(f"{_TODAY} < ?", (_midnight(), self._per_day)),
                )
            ]
        )
        if not await self._database.fetch_one(
            "SELECT 1 AS saved FROM audit_events WHERE id = ?", event_id
        ):
            raise PictureLimitError


def _guide(encoded: str) -> bytes:
    try:
        data = base64.b64decode(encoded, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise InvalidPhotoError("The guide picture did not arrive in one piece.") from exc
    info = inspect_image(data)
    if info is None or max(info.width, info.height) > MAX_GUIDE_EDGE:
        raise InvalidPhotoError(
            f"The guide must be a JPEG, PNG, or WebP of at most {MAX_GUIDE_EDGE} pixels."
        )
    return data


def _midnight() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT00:00:00")
