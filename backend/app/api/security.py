"""Request checks shared by every endpoint that uses a session cookie."""

from __future__ import annotations

from fastapi import Request

from app.core.errors import ApplicationError

_SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


class CrossSiteRequestError(ApplicationError):
    status_code = 403
    code = "cross_site_request"
    message = "Cross-site requests are not allowed."


def reject_cross_site(request: Request) -> None:
    """CSRF defense in depth, on top of the `SameSite` session cookie.

    Browsers always send `Sec-Fetch-Site` and scripts cannot forge it. Clients
    that omit it are not browsers and carry no ambient cookies.
    """

    if request.method in _SAFE_METHODS:
        return
    if request.headers.get("sec-fetch-site", "same-origin") != "same-origin":
        raise CrossSiteRequestError


def client_ip(request: Request) -> str:
    """The visitor's address, as reported by the frontend proxy."""

    return (
        request.headers.get("x-client-ip")
        or (request.client.host if request.client else None)
        or "unknown"
    )
