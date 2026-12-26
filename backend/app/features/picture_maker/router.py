"""New food pictures for the CMS. Admins only; staff save the ones they approve."""

from __future__ import annotations

import base64
from typing import Annotated

from fastapi import APIRouter, Depends, Request, Response, status
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from pydantic.alias_generators import to_camel

from app.api.errors import ErrorResponse
from app.db.dependencies import get_d1_database
from app.features.picture_maker.prompts import Subject
from app.features.picture_maker.service import PictureMakerService
from app.features.staff.dependencies import require_role
from app.features.staff.models import StaffUser
from app.pictures.ports import get_picture_maker

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]


class _ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="forbid")


class PictureMakerStatus(_ApiModel):
    ready: bool = Field(description="False where the picture service cannot be reached.")
    left_today: int


class PictureRequest(_ApiModel):
    subject: Subject = Field(description="A finished dish, or the kind of ingredient.")
    name: Name
    description: str = Field(default="", max_length=1000, description="What is in the dish.")
    details: str = Field(default="", max_length=300, description="A note from staff.")
    guide: str | None = Field(
        default=None,
        max_length=1_500_000,
        description="A picture to stay true to: base64, smaller than 512 pixels.",
    )
    best: bool = Field(default=False, description="Better and slower; uses more of the allowance.")


class PictureResponse(_ApiModel):
    image: str = Field(description="The picture as base64. It is not stored.")
    content_type: str
    left_today: int


def _no_store(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"


def get_picture_maker_service(request: Request) -> PictureMakerService:
    return PictureMakerService(
        get_d1_database(request),
        get_picture_maker(request),
        request.app.state.settings.pictures_per_day,
    )


Service = Annotated[PictureMakerService, Depends(get_picture_maker_service)]
Admin = Annotated[StaffUser, Depends(require_role("admin"))]

router = APIRouter(
    prefix="/cms/pictures",
    tags=["cms"],
    dependencies=[Depends(_no_store)],
    responses={
        code: {"model": ErrorResponse}
        for code in (
            status.HTTP_401_UNAUTHORIZED,
            status.HTTP_403_FORBIDDEN,
            status.HTTP_429_TOO_MANY_REQUESTS,
            status.HTTP_502_BAD_GATEWAY,
            status.HTTP_503_SERVICE_UNAVAILABLE,
        )
    },
)


@router.get("", response_model=PictureMakerStatus, summary="Whether pictures can be made now")
async def get_status(_: Admin, service: Service) -> PictureMakerStatus:
    return PictureMakerStatus(ready=service.ready, left_today=await service.left_today())


@router.post("", response_model=PictureResponse, summary="Make a food picture")
async def make_picture(body: PictureRequest, user: Admin, service: Service) -> PictureResponse:
    data, content_type = await service.make(
        body.subject,
        body.name,
        description=body.description,
        details=body.details,
        guide=body.guide,
        best=body.best,
        actor_id=user.id,
    )
    return PictureResponse(
        image=base64.b64encode(data).decode("ascii"),
        content_type=content_type,
        left_today=await service.left_today(),
    )
