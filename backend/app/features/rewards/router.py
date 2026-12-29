"""The rewards program: the list customers see, and its settings for admins."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, Query, Request, Response, status
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from pydantic.alias_generators import to_camel

from app.api.errors import ErrorResponse
from app.db.dependencies import get_d1_database
from app.features.catalog_admin.repository import D1CatalogAdminRepository
from app.features.customers.dependencies import current_customer
from app.features.customers.models import Customer
from app.features.menu.dependencies import get_menu_repository
from app.features.rewards.dependencies import get_points_service
from app.features.rewards.models import Program, ProgramSettings, Reward, RewardFields
from app.features.rewards.points import Balance, CustomerPoints, Entry, PointsService
from app.features.rewards.repository import D1RewardsRepository
from app.features.rewards.service import RewardsService
from app.features.staff.dependencies import require_role
from app.features.staff.models import StaffUser


class _ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class PublicRewardResponse(_ApiModel):
    id: str
    points: int
    product_id: str
    product_name: str
    variant_name: str | None = Field(description="Empty when the product has one size only.")
    media_refs: list[Any]


class PublicRewardsResponse(_ApiModel):
    enabled: bool = Field(description="When false, there are no items.")
    earning: bool = Field(description="Whether orders placed now earn points.")
    points_per_dollar: int
    expiry_days: int
    rewards_per_order: int
    earning_orders_per_day: int
    items: list[PublicRewardResponse] = Field(description="Fewest points first.")


class ProgramInput(_ApiModel):
    enabled: bool
    points_per_dollar: int = Field(ge=1, le=100)
    expiry_days: int = Field(ge=30, le=3650)
    rewards_per_order: int = Field(ge=1, le=20)
    earning_orders_per_day: int = Field(ge=1, le=50)


class ProgramUpdateRequest(ProgramInput):
    updated_at: str = Field(min_length=1, max_length=64)

    def to_settings(self) -> ProgramSettings:
        return ProgramSettings(**self.model_dump(exclude={"updated_at"}))


class ProgramResponse(ProgramInput):
    updated_at: str

    @classmethod
    def build(cls, program: Program) -> ProgramResponse:
        return cls(**vars(program.settings), updated_at=program.updated_at)


class RewardInput(_ApiModel):
    product_id: str = Field(min_length=1, max_length=160)
    variant_id: str = Field(min_length=1, max_length=160)
    points: int = Field(ge=1, le=100_000)
    published: bool

    def to_fields(self) -> RewardFields:
        return RewardFields(self.product_id, self.variant_id, self.points, self.published)


class RewardUpdateRequest(RewardInput):
    updated_at: str = Field(min_length=1, max_length=64)


class RewardResponse(RewardInput):
    id: str
    updated_at: str

    @classmethod
    def build(cls, reward: Reward) -> RewardResponse:
        return cls(id=reward.id, **vars(reward.fields), updated_at=reward.updated_at)


class RewardOrderRequest(_ApiModel):
    ids: list[str] = Field(min_length=1, max_length=500, description="Every reward, in order.")


class MenuPriceResponse(_ApiModel):
    product_id: str
    variant_id: str
    amount: str


class RewardsOverviewResponse(_ApiModel):
    program: ProgramResponse
    items: list[RewardResponse] = Field(description="Fewest points first.")
    prices: list[MenuPriceResponse] = Field(
        description="Lowest price of each size on the menu, at any restaurant."
    )


def _no_store(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"


def get_rewards_service(request: Request) -> RewardsService:
    database = get_d1_database(request)
    return RewardsService(
        D1RewardsRepository(database),
        D1CatalogAdminRepository(database),
        get_menu_repository(request),
    )


EntryKind = Literal["earned", "spent", "returned", "refunded", "expired", "adjusted"]


def _moment(seconds: int) -> datetime:
    return datetime.fromtimestamp(seconds, timezone.utc)


class BalanceResponse(_ApiModel):
    enabled: bool
    points: int
    expires_at: datetime | None = Field(
        description="When all points expire; empty without points and while the program is off."
    )

    @classmethod
    def build(cls, balance: Balance) -> BalanceResponse:
        expires_at = balance.expires_at
        return cls(
            enabled=balance.enabled,
            points=balance.points,
            expires_at=_moment(expires_at) if expires_at is not None else None,
        )


class EntryResponse(_ApiModel):
    id: int
    kind: EntryKind
    points: int = Field(description="Below zero when points were taken off.")
    created_at: datetime
    order_id: str | None
    order_number: str | None

    @classmethod
    def _fields(cls, entry: Entry) -> dict[str, Any]:
        return dict(
            id=entry.seq,
            kind=entry.kind,
            points=entry.points,
            created_at=_moment(entry.created_at),
            order_id=entry.order_id,
            order_number=entry.order_number,
        )


class HistoryResponse(_ApiModel):
    items: list[EntryResponse] = Field(description="Newest first.")
    next_before: int | None = Field(description="Pass as `before` to get older entries.")


class StaffEntryResponse(EntryResponse):
    reason: str | None
    staff_name: str | None


class CustomerPointsResponse(_ApiModel):
    customer_id: str
    name: str
    email: str
    balance: BalanceResponse
    entries: list[StaffEntryResponse] = Field(description="The newest 50.")

    @classmethod
    def build(cls, found: CustomerPoints) -> CustomerPointsResponse:
        return cls(
            customer_id=found.customer_id,
            name=found.name,
            email=found.email,
            balance=BalanceResponse.build(found.balance),
            entries=[
                StaffEntryResponse(
                    **EntryResponse._fields(entry),
                    reason=entry.reason,
                    staff_name=entry.staff_name,
                )
                for entry in found.entries
            ],
        )


class FindCustomerRequest(_ApiModel):
    email: str = Field(min_length=3, max_length=254)


class AdjustmentRequest(_ApiModel):
    points: int = Field(ge=-100_000, le=100_000, description="Below zero removes points.")
    reason: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=3, max_length=200)
    ] = Field(description="For staff only.")
    expected_balance: int = Field(
        ge=0, description="What the admin saw, so a repeated request changes nothing."
    )


Points = Annotated[PointsService, Depends(get_points_service)]
Service = Annotated[RewardsService, Depends(get_rewards_service)]
Admin = Annotated[StaffUser, Depends(require_role("admin"))]

ENTRIES_PER_PAGE = 20

public_router = APIRouter(tags=["rewards"])


@public_router.get(
    "/rewards", response_model=PublicRewardsResponse, summary="The rewards customers can get"
)
async def get_rewards(request: Request, service: Service) -> PublicRewardsResponse:
    settings, rewards = await service.public()
    return PublicRewardsResponse(
        **vars(settings),
        earning=settings.enabled and request.app.state.settings.ordering_enabled,
        items=[PublicRewardResponse(**vars(reward)) for reward in rewards],
    )


@public_router.get(
    "/account/rewards",
    response_model=BalanceResponse,
    dependencies=[Depends(_no_store)],
    summary="Your points",
)
async def get_balance(
    points: Points, customer: Customer = Depends(current_customer)
) -> BalanceResponse:
    return BalanceResponse.build(await points.balance(customer.id))


@public_router.get(
    "/account/rewards/history",
    response_model=HistoryResponse,
    dependencies=[Depends(_no_store)],
    summary="How your points changed",
)
async def get_history(
    points: Points,
    before: int | None = Query(default=None, ge=0, le=2**32),
    customer: Customer = Depends(current_customer),
) -> HistoryResponse:
    entries = await points.history(customer.id, before=before, limit=ENTRIES_PER_PAGE)
    return HistoryResponse(
        items=[EntryResponse(**EntryResponse._fields(entry)) for entry in entries],
        next_before=entries[-1].seq if len(entries) == ENTRIES_PER_PAGE else None,
    )


router = APIRouter(
    prefix="/cms/rewards",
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


@router.get("", response_model=RewardsOverviewResponse, summary="Rewards settings and list")
async def get_rewards_overview(_: Admin, service: Service) -> RewardsOverviewResponse:
    overview = await service.overview()
    return RewardsOverviewResponse(
        program=ProgramResponse.build(overview.program),
        items=[RewardResponse.build(reward) for reward in overview.rewards],
        prices=[
            MenuPriceResponse(
                product_id=price.product_id,
                variant_id=price.variant_id,
                amount=f"{price.amount:.2f}",
            )
            for price in overview.prices
        ],
    )


@router.put("/program", response_model=ProgramResponse, summary="Change the rewards settings")
async def save_program(
    body: ProgramUpdateRequest, user: Admin, service: Service
) -> ProgramResponse:
    return ProgramResponse.build(
        await service.save_program(body.to_settings(), body.updated_at, actor_id=user.id)
    )


@router.put("/order", status_code=status.HTTP_204_NO_CONTENT, summary="Put rewards in order")
async def reorder_rewards(body: RewardOrderRequest, user: Admin, service: Service) -> None:
    await service.reorder(body.ids, actor_id=user.id)


@router.post(
    "", response_model=RewardResponse, status_code=status.HTTP_201_CREATED, summary="Add a reward"
)
async def create_reward(body: RewardInput, user: Admin, service: Service) -> RewardResponse:
    return RewardResponse.build(await service.create(body.to_fields(), actor_id=user.id))


@router.put("/{reward_id}", response_model=RewardResponse, summary="Change or hide a reward")
async def update_reward(
    reward_id: str, body: RewardUpdateRequest, user: Admin, service: Service
) -> RewardResponse:
    return RewardResponse.build(
        await service.update(reward_id, body.to_fields(), body.updated_at, actor_id=user.id)
    )


@router.post(
    "/accounts/find",
    response_model=CustomerPointsResponse,
    summary="Find a customer's points by email",
    description="A POST, so that email addresses do not end up in logs.",
)
async def find_customer(
    body: FindCustomerRequest, _: Admin, points: Points
) -> CustomerPointsResponse:
    return CustomerPointsResponse.build(await points.find(body.email))


@router.post(
    "/accounts/{customer_id}/adjustments",
    response_model=CustomerPointsResponse,
    summary="Add or remove points",
)
async def adjust_points(
    customer_id: str, body: AdjustmentRequest, user: Admin, points: Points
) -> CustomerPointsResponse:
    return CustomerPointsResponse.build(
        await points.adjust(
            customer_id,
            body.points,
            body.reason,
            expected_balance=body.expected_balance,
            actor_id=user.id,
        )
    )
