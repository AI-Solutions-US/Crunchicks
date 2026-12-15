from fastapi import APIRouter, Depends, Request, Response, status

from app.api.errors import ErrorResponse
from app.api.security import client_ip, reject_cross_site
from app.features.staff.dependencies import (
    SESSION_COOKIE,
    current_staff,
    get_staff_service,
)
from app.features.staff.models import StaffUser
from app.features.staff.schemas import (
    ChangePasswordRequest,
    SignInRequest,
    StaffUserResponse,
)
from app.features.staff.service import StaffService

router = APIRouter(
    prefix="/cms/session",
    tags=["cms"],
    responses={
        status.HTTP_401_UNAUTHORIZED: {
            "model": ErrorResponse,
            "description": "Not signed in, or the credentials are wrong.",
        },
    },
)


@router.post(
    "",
    response_model=StaffUserResponse,
    summary="Sign in to the CMS",
    dependencies=[Depends(reject_cross_site)],
)
async def sign_in(
    body: SignInRequest,
    request: Request,
    response: Response,
    service: StaffService = Depends(get_staff_service),
) -> StaffUserResponse:
    session = await service.sign_in(body.email, body.password, client_ip(request))
    response.set_cookie(
        SESSION_COOKIE,
        session.token,
        max_age=session.max_age_seconds,
        path="/",
        httponly=True,
        secure=request.app.state.settings.session_cookie_secure,
        samesite="lax",
    )
    response.headers["Cache-Control"] = "no-store"
    return StaffUserResponse.from_user(session.user)


@router.get("", response_model=StaffUserResponse, summary="Get the signed-in user")
async def get_session(
    response: Response, user: StaffUser = Depends(current_staff)
) -> StaffUserResponse:
    response.headers["Cache-Control"] = "no-store"
    return StaffUserResponse.from_user(user)


@router.delete(
    "",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Sign out",
    dependencies=[Depends(reject_cross_site)],
)
async def sign_out(
    request: Request,
    response: Response,
    service: StaffService = Depends(get_staff_service),
) -> None:
    await service.sign_out(request.cookies.get(SESSION_COOKIE))
    response.delete_cookie(SESSION_COOKIE, path="/")


@router.put(
    "/password",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Change your password",
)
async def change_password(
    body: ChangePasswordRequest,
    request: Request,
    user: StaffUser = Depends(current_staff),
    service: StaffService = Depends(get_staff_service),
) -> None:
    await service.change_password(
        user,
        request.cookies[SESSION_COOKIE],
        current=body.current_password,
        new=body.new_password,
    )
