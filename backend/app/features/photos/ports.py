from __future__ import annotations

from typing import Protocol

from app.features.photos.models import Photo, TargetType


class PhotoRepository(Protocol):
    async def target_exists(self, target_type: TargetType, target_id: str) -> bool: ...

    async def list_photos(self) -> list[Photo]: ...

    async def get_photo(self, target_type: TargetType, target_id: str) -> Photo | None: ...

    async def save_photo(self, photo: Photo, *, replaces: str | None, actor_id: str) -> bool: ...

    async def set_alt_text(
        self, photo: Photo, alt_text: str, *, updated_at: str, actor_id: str
    ) -> bool: ...

    async def delete_photo(self, photo: Photo, *, actor_id: str) -> bool: ...
