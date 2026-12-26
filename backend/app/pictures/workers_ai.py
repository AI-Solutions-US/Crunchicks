"""FLUX.2 on Cloudflare Workers AI, through the Worker's `AI` binding.

The model takes a multipart form. The Workers API wants the form's body and its
content type, which `Response` works out:
https://developers.cloudflare.com/changelog/post/2026-01-15-flux-2-klein-4b-workers-ai/
"""

from __future__ import annotations

import base64
import logging
from typing import Any

from app.pictures.ports import PictureAllowanceError, PictureMakerError, PictureRefusedError

logger = logging.getLogger(__name__)

FAST_MODEL = "@cf/black-forest-labs/flux-2-klein-4b"
BEST_MODEL = "@cf/black-forest-labs/flux-2-klein-9b"


class WorkersAiPictureMaker:
    def __init__(self, ai: Any) -> None:
        self._ai = ai

    async def make(
        self, prompt: str, *, width: int, height: int, guides: list[bytes], best: bool
    ) -> bytes:
        fields: list[tuple[str, str | bytes]] = [
            ("prompt", prompt),
            ("width", str(width)),
            ("height", str(height)),
            *((f"input_image_{index}", guide) for index, guide in enumerate(guides)),
        ]
        try:
            result = await self._ai.run(
                BEST_MODEL if best else FAST_MODEL, {"multipart": _multipart(fields)}
            )
            return base64.b64decode(result["image"], validate=True)
        except Exception as exc:
            text = str(exc).lower()
            logger.warning("Workers AI failed: %s", text[:300])
            if "neurons" in text or "allocation" in text:
                raise PictureAllowanceError from exc
            if "flagged" in text or "nsfw" in text:
                raise PictureRefusedError from exc
            raise PictureMakerError from exc


def _multipart(fields: list[tuple[str, str | bytes]]) -> Any:
    """The form as `{ body, contentType }`. Works only inside a Worker."""

    from js import Blob, FormData, Object, Response
    from pyodide.ffi import to_js

    form = FormData.new()
    for name, value in fields:
        form.append(name, Blob.new(to_js([to_js(value)])) if isinstance(value, bytes) else value)
    response = Response.new(form)
    multipart = Object.new()
    multipart.body = response.body
    multipart.contentType = response.headers.get("content-type")
    return multipart
