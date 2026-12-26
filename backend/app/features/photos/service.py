from __future__ import annotations

import base64
import binascii
from datetime import datetime, timezone
import logging
import re
import uuid

from app.core.errors import ApplicationError
from app.features.photos.images import CONTENT_TYPES, ImageInfo, inspect_image
from app.features.photos.models import Photo, PhotoFile, TargetType, storage_key
from app.features.photos.ports import PhotoRepository
from app.storage.media import MediaStorage, MediaStorageError, MediaStorageUnavailableError

logger = logging.getLogger(__name__)

# Base64 makes these a third larger; the frontend proxy accepts 6 MB.
MAX_TOTAL_BYTES = 4 * 1024 * 1024
MAX_FILES = 4
MAX_EDGE = 2400
MIN_EDGE = 300

_PHOTO_ID = re.compile(r"[0-9a-f]{32}")
_FILE_NAME = re.compile(r"[1-9][0-9]{0,3}\.(jpg|png|webp)")


class PhotoTargetNotFoundError(ApplicationError):
    status_code = 404
    code = "photo_target_not_found"
    message = "This item is not on the current menu."


class PhotoNotFoundError(ApplicationError):
    status_code = 404
    code = "photo_not_found"
    message = "Photo not found."


class PhotoConflictError(ApplicationError):
    status_code = 409
    code = "edit_conflict"
    message = "Someone else changed this photo. Reload the page and try again."


class InvalidPhotoError(ApplicationError):
    status_code = 422
    code = "invalid_photo"


class PhotoTooLargeError(ApplicationError):
    status_code = 413
    code = "photo_too_large"
    message = "The photo is too large. All sizes together may be 4 MB."


class PhotoService:
    def __init__(self, repository: PhotoRepository, storage: MediaStorage | None) -> None:
        self._repository = repository
        self._storage = storage

    @property
    def storage_ready(self) -> bool:
        return self._storage is not None

    async def list_photos(self) -> list[Photo]:
        return await self._repository.list_photos()

    async def save(
        self,
        target_type: TargetType,
        target_id: str,
        *,
        encoded_files: list[str],
        alt_text: str,
        replaces: str | None,
        actor_id: str,
        ai_made: bool = False,
    ) -> Photo:
        storage = self._require_storage()
        images = read_images(encoded_files)
        if not await self._repository.target_exists(target_type, target_id):
            raise PhotoTargetNotFoundError
        previous = await self._repository.get_photo(target_type, target_id)
        if (previous.photo_id if previous else None) != replaces:
            raise PhotoConflictError

        photo = Photo(
            target_type=target_type,
            target_id=target_id,
            # A new ID each time: files are cached for a year under their address.
            photo_id=uuid.uuid4().hex,
            alt_text=alt_text,
            files=[
                PhotoFile(f"{info.width}.{info.extension}", info.width, info.height)
                for info, _ in images
            ],
            updated_at=_now(),
            ai_made=ai_made,
        )
        # Files first: a saved photo must never point at missing files.
        try:
            for (info, data), key in zip(images, photo.keys):
                await storage.put(key, data, CONTENT_TYPES[info.extension])
        except (MediaStorageError, OSError):
            await self._delete_files(photo)
            raise
        # If this raises, the photo may still have been saved, so its files stay.
        saved = await self._repository.save_photo(photo, replaces=replaces, actor_id=actor_id)
        if not saved:
            await self._delete_files(photo)
            raise PhotoConflictError
        if previous is not None:
            await self._delete_files(previous)
        return photo

    async def describe(
        self, target_type: TargetType, target_id: str, photo_id: str, alt_text: str, actor_id: str
    ) -> Photo:
        photo = await self._current(target_type, target_id, photo_id)
        if alt_text != photo.alt_text and not await self._repository.set_alt_text(
            photo, alt_text, updated_at=_now(), actor_id=actor_id
        ):
            raise PhotoConflictError
        return await self._current(target_type, target_id, photo_id)

    async def remove(
        self, target_type: TargetType, target_id: str, photo_id: str, actor_id: str
    ) -> None:
        photo = await self._current(target_type, target_id, photo_id)
        if not await self._repository.delete_photo(photo, actor_id=actor_id):
            raise PhotoConflictError
        await self._delete_files(photo)

    async def read_file(self, photo_id: str, name: str) -> tuple[bytes, str]:
        """A stored file and its content type. Names outside our pattern are unknown."""

        if not _PHOTO_ID.fullmatch(photo_id) or not _FILE_NAME.fullmatch(name):
            raise PhotoNotFoundError
        data = await self._require_storage().get(storage_key(photo_id, name))
        if data is None:
            raise PhotoNotFoundError
        return data, CONTENT_TYPES[name.rsplit(".", 1)[1]]

    async def _current(self, target_type: TargetType, target_id: str, photo_id: str) -> Photo:
        photo = await self._repository.get_photo(target_type, target_id)
        if photo is None:
            raise PhotoNotFoundError
        if photo.photo_id != photo_id:
            raise PhotoConflictError
        return photo

    def _require_storage(self) -> MediaStorage:
        if self._storage is None:
            raise MediaStorageUnavailableError
        return self._storage

    async def _delete_files(self, photo: Photo) -> None:
        """Best effort: a file left behind costs a little storage, nothing else."""

        if self._storage is None:
            return
        try:
            await self._storage.delete(photo.keys)
        except (MediaStorageError, OSError):
            logger.warning("Could not delete the files of photo %s", photo.photo_id)


def read_images(encoded_files: list[str]) -> list[tuple[ImageInfo, bytes]]:
    # Checked before decoding, so an oversized upload costs little.
    if sum(len(encoded) for encoded in encoded_files) * 3 // 4 > MAX_TOTAL_BYTES:
        raise PhotoTooLargeError
    images: list[tuple[ImageInfo, bytes]] = []
    for encoded in encoded_files:
        try:
            data = base64.b64decode(encoded, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise InvalidPhotoError("The photo did not arrive in one piece. Try again.") from exc
        info = inspect_image(data)
        if info is None:
            raise InvalidPhotoError("This is not a photo we can use. Use a JPEG, PNG, or WebP file.")
        if max(info.width, info.height) > MAX_EDGE:
            raise InvalidPhotoError(f"A photo may be at most {MAX_EDGE} pixels wide or high.")
        images.append((info, data))

    images.sort(key=lambda image: image[0].width)
    largest = images[-1][0]
    if min(largest.width, largest.height) < MIN_EDGE:
        raise InvalidPhotoError(
            f"The photo is too small. It needs at least {MIN_EDGE} pixels on each side."
        )
    if len({info.width for info, _ in images}) != len(images):
        raise InvalidPhotoError("Each size of the photo must have a different width.")
    for info, _ in images:
        # Rounding moves the short side by at most a pixel.
        if abs(info.height - info.width * largest.height / largest.width) > 1.5:
            raise InvalidPhotoError("Every size must show the same photo.")
    return images


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()
