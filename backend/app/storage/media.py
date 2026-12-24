"""Where uploaded image files live: Cloudflare R2, or a folder in development."""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any, Protocol

from fastapi import Request

from app.core.errors import ApplicationError

logger = logging.getLogger(__name__)


class MediaStorageUnavailableError(ApplicationError):
    status_code = 503
    code = "media_storage_unavailable"
    message = "Photo storage is not switched on yet, so photos cannot be saved."


class MediaStorageError(ApplicationError):
    status_code = 502
    code = "media_storage_error"
    message = "Photo storage did not answer. Please try again."


class MediaStorage(Protocol):
    async def put(self, key: str, data: bytes, content_type: str) -> None: ...

    async def get(self, key: str) -> bytes | None: ...

    async def delete(self, keys: list[str]) -> None: ...


class LocalMediaStorage:
    """Files in a folder. Keys are built by the application, never by a visitor."""

    def __init__(self, root: Path) -> None:
        self._root = root

    async def put(self, key: str, data: bytes, content_type: str) -> None:
        path = self._root / key
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)

    async def get(self, key: str) -> bytes | None:
        path = self._root / key
        return path.read_bytes() if path.is_file() else None

    async def delete(self, keys: list[str]) -> None:
        for key in keys:
            (self._root / key).unlink(missing_ok=True)


class R2MediaStorage:
    """An R2 bucket binding, as wrapped by the Workers Python SDK."""

    def __init__(self, bucket: Any) -> None:
        self._bucket = bucket

    async def put(self, key: str, data: bytes, content_type: str) -> None:
        try:
            await self._bucket.put(
                key, data, {"httpMetadata": {"contentType": content_type}}
            )
        except Exception as exc:
            logger.exception("R2 put failed")
            raise MediaStorageError from exc

    async def get(self, key: str) -> bytes | None:
        try:
            found = await self._bucket.get(key)
            if found is None:
                return None
            # The SDK hands an ArrayBuffer over as a memoryview.
            return bytes(await found.arrayBuffer())
        except Exception as exc:
            logger.exception("R2 get failed")
            raise MediaStorageError from exc

    async def delete(self, keys: list[str]) -> None:
        try:
            await self._bucket.delete(keys)
        except Exception as exc:
            logger.exception("R2 delete failed")
            raise MediaStorageError from exc


def get_media_storage(request: Request) -> MediaStorage | None:
    """The configured storage, or None while it is not switched on."""

    return request.app.state.media_storage
