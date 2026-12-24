from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Literal

TargetType = Literal["product", "category"]


@dataclass(frozen=True)
class PhotoFile:
    """One size of a photo. `name` is "{width}.{extension}"."""

    name: str
    width: int
    height: int


@dataclass(frozen=True)
class Photo:
    target_type: TargetType
    target_id: str
    photo_id: str
    alt_text: str
    files: list[PhotoFile]
    updated_at: str

    @property
    def keys(self) -> list[str]:
        return [storage_key(self.photo_id, file.name) for file in self.files]


def storage_key(photo_id: str, name: str) -> str:
    return f"photos/{photo_id}/{name}"


def media_ref(photo_id: str, alt_text: str, files: list[dict[str, Any]]) -> dict[str, Any]:
    """The public form of a photo, as listed in `mediaRefs`. Smallest size first."""

    return {
        "photoId": photo_id,
        "alt": alt_text,
        "files": [
            {
                "url": f"/api/v1/media/{photo_id}/{file['name']}",
                "width": file["width"],
                "height": file["height"],
            }
            for file in files
        ],
    }
