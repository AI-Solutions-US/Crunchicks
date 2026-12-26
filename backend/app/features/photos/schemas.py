from __future__ import annotations

from dataclasses import asdict
from typing import Annotated, Any

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from pydantic.alias_generators import to_camel

from app.features.photos.models import Photo, TargetType, media_ref
from app.features.photos.service import MAX_FILES

AltText = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)
]


class _ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="forbid")


class PhotoSaveRequest(_ApiModel):
    alt_text: AltText = Field(description="What the photo shows, for people who cannot see it.")
    replaces: str | None = Field(
        description="ID of the photo being replaced; null when there is none yet."
    )
    files: list[str] = Field(
        min_length=1,
        max_length=MAX_FILES,
        description="The same photo in different widths, each a base64 JPEG, PNG, or WebP.",
    )
    ai_made: bool = Field(default=False, description="Made with AI, not photographed.")


class PhotoDescribeRequest(_ApiModel):
    photo_id: str
    alt_text: AltText


class PhotoFileResponse(_ApiModel):
    url: str
    width: int
    height: int


class PhotoResponse(_ApiModel):
    target_type: TargetType
    target_id: str
    photo_id: str
    alt: str
    files: list[PhotoFileResponse]
    ai_made: bool
    updated_at: str

    @classmethod
    def from_photo(cls, photo: Photo) -> "PhotoResponse":
        ref: dict[str, Any] = media_ref(
            photo.photo_id, photo.alt_text, [asdict(file) for file in photo.files]
        )
        return cls(
            target_type=photo.target_type,
            target_id=photo.target_id,
            photo_id=ref["photoId"],
            alt=ref["alt"],
            files=ref["files"],
            ai_made=photo.ai_made,
            updated_at=photo.updated_at,
        )


class PhotoListResponse(_ApiModel):
    storage_ready: bool = Field(description="False until image storage is switched on.")
    items: list[PhotoResponse]
