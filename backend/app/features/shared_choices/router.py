"""Shared lists of choices: one edit counts for every product. Admins only."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request, Response, status
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.api.errors import ErrorResponse
from app.db.dependencies import get_d1_database
from app.features.catalog_admin.options import MAX_OPTIONS_PER_GROUP
from app.features.catalog_admin.repository import D1CatalogAdminRepository
from app.features.catalog_admin.schemas import ExtraPrice, OptionName
from app.features.shared_choices.lists import ChoiceList
from app.features.shared_choices.repository import D1SharedChoicesRepository
from app.features.shared_choices.service import ChoiceEdit, SharedChoicesService, Use
from app.features.staff.dependencies import require_role
from app.features.staff.models import StaffUser


class _ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class SharedChoiceInput(_ApiModel):
    option_id: str | None = Field(
        default=None, max_length=160, description="Empty adds a new choice."
    )
    name: OptionName
    price_adjustment: ExtraPrice | None = Field(
        default=None, description="Extra price such as 1.00; empty for none."
    )

    def to_edit(self) -> ChoiceEdit:
        return ChoiceEdit(self.option_id, self.name, self.price_adjustment)


class ChoiceListInput(_ApiModel):
    name: OptionName
    options: list[SharedChoiceInput] = Field(min_length=1, max_length=MAX_OPTIONS_PER_GROUP)


class ChoiceListCreateRequest(ChoiceListInput):
    release_id: str = Field(min_length=1, max_length=128)
    use_where_same: bool = Field(
        default=False,
        description="Put every question that offers exactly these choices now on the list.",
    )


class ChoiceListUpdateRequest(ChoiceListInput):
    updated_at: str = Field(min_length=1, max_length=64)


class SharedChoiceResponse(_ApiModel):
    option_id: str
    name: str
    price_adjustment: str | None


class ChoiceListUse(_ApiModel):
    product_id: str
    product_name: str
    title: str = Field(description="The question that uses the list.")


class ChoiceListResponse(_ApiModel):
    id: str
    name: str
    updated_at: str
    options: list[SharedChoiceResponse]
    uses: list[ChoiceListUse]

    @classmethod
    def build(cls, choices: ChoiceList, uses: list[Use]) -> ChoiceListResponse:
        return cls(
            id=choices.id,
            name=choices.name,
            updated_at=choices.updated_at,
            options=[
                SharedChoiceResponse(
                    option_id=option.option_id,
                    name=option.name,
                    price_adjustment=f"{option.price:.2f}" if option.price else None,
                )
                for option in choices.options
            ],
            uses=[
                ChoiceListUse(product_id=u.product_id, product_name=u.product_name, title=u.title)
                for u in uses
            ],
        )


class ChoiceListsResponse(_ApiModel):
    items: list[ChoiceListResponse]


def _no_store(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"


def get_shared_choices_service(request: Request) -> SharedChoicesService:
    database = get_d1_database(request)
    return SharedChoicesService(
        D1SharedChoicesRepository(database), D1CatalogAdminRepository(database)
    )


Service = Annotated[SharedChoicesService, Depends(get_shared_choices_service)]
Admin = Annotated[StaffUser, Depends(require_role("admin"))]

router = APIRouter(
    prefix="/cms/choice-lists",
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


@router.get("", response_model=ChoiceListsResponse, summary="Shared lists, and where they are used")
async def get_choice_lists(_: Admin, service: Service) -> ChoiceListsResponse:
    return ChoiceListsResponse(
        items=[ChoiceListResponse.build(*item) for item in await service.overview()]
    )


@router.post(
    "",
    response_model=ChoiceListResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add a shared list",
)
async def create_choice_list(
    body: ChoiceListCreateRequest, user: Admin, service: Service
) -> ChoiceListResponse:
    return ChoiceListResponse.build(
        *await service.create(
            body.name,
            [option.to_edit() for option in body.options],
            release_id=body.release_id,
            use_where_same=body.use_where_same,
            actor_id=user.id,
        )
    )


@router.put(
    "/{list_id}",
    response_model=ChoiceListResponse,
    summary="Edit a list for every product that uses it",
)
async def update_choice_list(
    list_id: str, body: ChoiceListUpdateRequest, user: Admin, service: Service
) -> ChoiceListResponse:
    return ChoiceListResponse.build(
        *await service.update(
            list_id,
            body.name,
            [option.to_edit() for option in body.options],
            body.updated_at,
            actor_id=user.id,
        )
    )


@router.delete(
    "/{list_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Remove a list nothing uses"
)
async def remove_choice_list(
    list_id: str,
    updated_at: Annotated[str, Query(alias="updatedAt")],
    user: Admin,
    service: Service,
) -> None:
    await service.remove(list_id, updated_at, actor_id=user.id)
