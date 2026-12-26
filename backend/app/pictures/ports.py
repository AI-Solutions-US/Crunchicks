"""The picture service, whichever provider is behind it."""

from __future__ import annotations

from typing import Protocol

from fastapi import Request

from app.core.errors import ApplicationError


class PictureMakerUnavailableError(ApplicationError):
    status_code = 503
    code = "picture_maker_unavailable"
    message = "Making pictures works only on the published site, not here."


class PictureMakerError(ApplicationError):
    status_code = 502
    code = "picture_maker_error"
    message = "The picture service did not answer. Please try again."


class PictureRefusedError(ApplicationError):
    status_code = 422
    code = "picture_refused"
    message = "The picture service refused this request. Describe the food in other words."


class PictureAllowanceError(ApplicationError):
    status_code = 429
    code = "picture_allowance_used"
    message = "Cloudflare's free pictures for today are used up. They start again at midnight UTC."


class PictureMaker(Protocol):
    async def make(
        self, prompt: str, *, width: int, height: int, guides: list[bytes], best: bool
    ) -> bytes:
        """A JPEG, PNG, or WebP file. `guides` are pictures to stay true to."""
        ...


def get_picture_maker(request: Request) -> PictureMaker | None:
    """The configured service, or None where there is none."""

    return request.app.state.picture_maker
