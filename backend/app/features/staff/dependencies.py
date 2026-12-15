from __future__ import annotations

from collections.abc import Awaitable, Callable

from fastapi import Depends, Request

from app.core.errors import ApplicationError
from app.db.dependencies import get_d1_database
from app.features.staff.models import StaffRole, StaffUser
from app.features.staff.ports import StaffRepository
from app.features.staff.repository import D1StaffRepository
from app.features.staff.service import StaffService

SESSION_COOKIE = "crunchicks_cms_session"
_SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


class CrossSiteRequestError(ApplicationError):
    status_code = 403
    code = "cross_site_request"
    message = "Cross-site requests are not allowed."


class ForbiddenError(ApplicationError):
    status_code = 403
    code = "forbidden"
    message = "Your account does not have permission to do this."


def get_staff_repository(request: Request) -> StaffRepository:
    return D1StaffRepository(get_d1_database(request))


def get_staff_service(
    repository: StaffRepository = Depends(get_staff_repository),
) -> StaffService:
    return StaffService(repository)


def reject_cross_site(request: Request) -> None:
    """CSRF defense in depth, on top of the `SameSite` session cookie.

    Browsers always send `Sec-Fetch-Site` and scripts cannot forge it. Clients
    that omit it are not browsers and carry no ambient cookies.
    """

    if request.method in _SAFE_METHODS:
        return
    if request.headers.get("sec-fetch-site", "same-origin") != "same-origin":
        raise CrossSiteRequestError


async def current_staff(
    request: Request,
    service: StaffService = Depends(get_staff_service),
) -> StaffUser:
    """Require a signed-in staff member."""

    reject_cross_site(request)
    return await service.authenticate(request.cookies.get(SESSION_COOKIE))


def require_role(*roles: StaffRole) -> Callable[..., Awaitable[StaffUser]]:
    async def dependency(user: StaffUser = Depends(current_staff)) -> StaffUser:
        if user.role not in roles:
            raise ForbiddenError
        return user

    return dependency


def client_ip(request: Request) -> str:
    """The visitor's address, as reported by the frontend proxy."""

    return (
        request.headers.get("x-client-ip")
        or (request.client.host if request.client else None)
        or "unknown"
    )
