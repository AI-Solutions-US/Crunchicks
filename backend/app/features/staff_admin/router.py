"""CMS endpoints for staff accounts. Admins only."""

from __future__ import annotations

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Request, Response, status
from pydantic import BaseModel, ConfigDict, StringConstraints
from pydantic.alias_generators import to_camel

from app.api.errors import ErrorResponse
from app.core.contact import Email
from app.db.d1 import Row
from app.db.dependencies import get_d1_database
from app.features.staff.dependencies import require_role
from app.features.staff.models import StaffRole, StaffUser
from app.features.staff_admin.repository import D1StaffAdminRepository
from app.features.staff_admin.service import StaffAdminService

DisplayName = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)
]


class _ApiModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel, populate_by_name=True, extra="ignore"
    )


class StaffCreateRequest(_ApiModel):
    email: Email
    display_name: DisplayName
    role: StaffRole


class StaffUpdateRequest(_ApiModel):
    display_name: DisplayName
    role: StaffRole
    status: Literal["active", "disabled"]
    updated_at: str


class StaffAccountResponse(_ApiModel):
    id: str
    email: str
    display_name: str
    role: StaffRole
    status: Literal["active", "disabled"]
    updated_at: str
    last_signed_in_at: str | None

    @classmethod
    def from_row(cls, row: Row) -> "StaffAccountResponse":
        return cls.model_validate(dict(row))


class StaffListResponse(_ApiModel):
    items: list[StaffAccountResponse]


class StaffPasswordResponse(_ApiModel):
    """The only response that carries a password, and only a new one."""

    account: StaffAccountResponse
    password: str


def _no_store(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"


def get_staff_admin_service(request: Request) -> StaffAdminService:
    return StaffAdminService(D1StaffAdminRepository(get_d1_database(request)))


router = APIRouter(
    prefix="/cms/staff",
    tags=["cms"],
    dependencies=[Depends(_no_store)],
    responses={
        code: {"model": ErrorResponse}
        for code in (
            status.HTTP_401_UNAUTHORIZED,
            status.HTTP_403_FORBIDDEN,
            status.HTTP_404_NOT_FOUND,
            status.HTTP_409_CONFLICT,
        )
    },
)
admin = require_role("admin")


@router.get("", response_model=StaffListResponse, summary="Every staff account")
async def list_staff(
    _: StaffUser = Depends(admin),
    service: StaffAdminService = Depends(get_staff_admin_service),
) -> StaffListResponse:
    accounts = await service.list_accounts()
    return StaffListResponse(items=[StaffAccountResponse.from_row(a) for a in accounts])


@router.post(
    "",
    response_model=StaffPasswordResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add a staff account and get its first password",
)
async def create_staff(
    body: StaffCreateRequest,
    actor: StaffUser = Depends(admin),
    service: StaffAdminService = Depends(get_staff_admin_service),
) -> StaffPasswordResponse:
    account, password = await service.create(actor, **body.model_dump())
    return StaffPasswordResponse(
        account=StaffAccountResponse.from_row(account), password=password
    )


@router.put(
    "/{user_id}",
    response_model=StaffAccountResponse,
    summary="Change a staff account's name, role, or status",
)
async def update_staff(
    user_id: str,
    body: StaffUpdateRequest,
    actor: StaffUser = Depends(admin),
    service: StaffAdminService = Depends(get_staff_admin_service),
) -> StaffAccountResponse:
    return StaffAccountResponse.from_row(
        await service.update(actor, user_id, **body.model_dump())
    )


@router.post(
    "/{user_id}/password-reset",
    response_model=StaffPasswordResponse,
    summary="Give a staff account a new password",
)
async def reset_staff_password(
    user_id: str,
    actor: StaffUser = Depends(admin),
    service: StaffAdminService = Depends(get_staff_admin_service),
) -> StaffPasswordResponse:
    account, password = await service.reset_password(actor, user_id)
    return StaffPasswordResponse(
        account=StaffAccountResponse.from_row(account), password=password
    )
