from __future__ import annotations

from datetime import datetime, time
from decimal import Decimal
from typing import Annotated, Literal
from zoneinfo import ZoneInfo

from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    field_validator,
    model_validator,
)
from pydantic.alias_generators import to_camel

from app.core.contact import Phone
from app.features.menu.schemas import ConfigurationIssue, SelectionInput
from app.features.orders.models import (
    NEXT_STATUSES,
    OpeningHours,
    Order,
    OrderingSettings,
    OrderItem,
    OrderStatus,
)

MAX_LINES = 40
MAX_QUANTITY = 99

OrderingState = Literal["open", "closed", "unavailable", "coming_soon"]


class _ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class OrderLineInput(_ApiModel):
    product_id: str = Field(min_length=1, max_length=160)
    variant_id: str = Field(min_length=1, max_length=160)
    quantity: int = Field(ge=1, le=MAX_QUANTITY)
    selections: list[SelectionInput] = Field(default_factory=list, max_length=100)


class QuoteRequest(_ApiModel):
    restaurant_id: str = Field(min_length=1, max_length=128)
    items: list[OrderLineInput] = Field(min_length=1, max_length=MAX_LINES)


class QuoteLine(_ApiModel):
    """One requested line, in request order. Prices are null with issues."""

    name: str | None
    variant_name: str | None
    options: list[str]
    quantity: int
    unit_price: str | None
    line_total: str | None
    issues: list[ConfigurationIssue]


class OrderingStatus(_ApiModel):
    state: OrderingState
    message: str
    asap_at: datetime | None = None
    slots: list[datetime] = Field(default_factory=list)


class QuoteResponse(_ApiModel):
    restaurant_id: str
    timezone: str
    currency: str
    valid: bool
    lines: list[QuoteLine]
    subtotal: str
    # Null while the restaurant has no tax rate.
    tax: str | None
    total: str | None
    ordering: OrderingStatus
    # What the order would earn. Guests see it too, but need an account to get it.
    reward_points: int | None = None


class PlaceOrderRequest(QuoteRequest):
    idempotency_key: str = Field(pattern=r"^[A-Za-z0-9-]{16,64}$")
    contact_name: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)
    ]
    contact_phone: Phone
    # Null means as soon as possible.
    pickup_at: AwareDatetime | None = None
    include_utensils: bool = False
    # What the customer saw, so a price change is never charged silently.
    expected_total: str = Field(pattern=r"^\d{1,7}\.\d{2}$")


class OrderItemResponse(_ApiModel):
    product_id: str
    name: str
    variant_name: str | None
    options: list[str]
    quantity: int
    unit_price: str
    line_total: str

    @classmethod
    def from_item(cls, item: OrderItem) -> "OrderItemResponse":
        return cls(
            product_id=item.product_id,
            name=item.name,
            variant_name=item.variant_name,
            options=item.options,
            quantity=item.quantity,
            unit_price=str(item.unit_price),
            line_total=str(item.line_total),
        )


class OrderEventResponse(_ApiModel):
    status: OrderStatus
    occurred_at: datetime


class OrderResponse(_ApiModel):
    """What anyone with the order link sees, so it has no contact details."""

    id: str
    number: str
    status: OrderStatus
    restaurant_id: str
    restaurant_name: str
    restaurant_address: str
    timezone: str
    ready_at: datetime
    is_asap: bool
    include_utensils: bool
    items: list[OrderItemResponse]
    currency: str
    subtotal: str
    tax: str
    total: str
    created_at: datetime
    events: list[OrderEventResponse]
    # Only for the customer who placed the order.
    reward_points: int | None = None

    @classmethod
    def _fields(cls, order: Order) -> dict:
        zone = ZoneInfo(order.restaurant["timezone"])

        def local(moment: int) -> datetime:
            return datetime.fromtimestamp(moment, zone)

        return dict(
            id=order.id,
            number=order.number,
            status=order.status,
            restaurant_id=order.restaurant_id,
            restaurant_name=order.restaurant["name"],
            restaurant_address=order.restaurant["address"],
            timezone=order.restaurant["timezone"],
            ready_at=local(order.ready_at),
            is_asap=order.is_asap,
            include_utensils=order.include_utensils,
            items=[OrderItemResponse.from_item(item) for item in order.items],
            currency=order.currency,
            subtotal=str(order.subtotal),
            tax=str(order.tax),
            total=str(order.total),
            created_at=local(order.created_at),
            events=[
                OrderEventResponse(
                    status=event.status, occurred_at=local(event.occurred_at)
                )
                for event in order.events
            ],
        )

    @classmethod
    def from_order(
        cls, order: Order, viewer_id: str | None = None
    ) -> "OrderResponse":
        own = viewer_id is not None and viewer_id == order.customer_id
        return cls(**cls._fields(order), reward_points=order.reward_points if own else None)


class OrderListResponse(_ApiModel):
    items: list[OrderResponse]
    # Pass as `before` to get older orders.
    next_before: int | None


class StaffOrderResponse(OrderResponse):
    contact_name: str
    contact_phone: str
    next_statuses: list[OrderStatus]

    @classmethod
    def from_order(
        cls, order: Order, viewer_id: str | None = None
    ) -> "StaffOrderResponse":
        return cls(
            **cls._fields(order),
            contact_name=order.contact_name,
            contact_phone=order.contact_phone,
            next_statuses=list(NEXT_STATUSES[order.status]),
        )


class StaffOrderListResponse(_ApiModel):
    items: list[StaffOrderResponse]


class ChangeStatusRequest(_ApiModel):
    current: OrderStatus
    status: OrderStatus


class OpeningHoursModel(_ApiModel):
    day: int = Field(ge=0, le=6, description="Monday is 0.")
    open: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    close: str = Field(
        pattern=r"^([01]\d|2[0-3]):[0-5]\d$",
        description="At or before `open` means the next day.",
    )


class OrderingSettingsModel(_ApiModel):
    accepts_orders: bool
    tax_rate_percent: str = Field(pattern=r"^\d{1,2}(\.\d{1,4})?$")
    prep_minutes: int = Field(ge=5, le=180)
    hours: list[OpeningHoursModel] = Field(max_length=7)

    @field_validator("hours")
    @classmethod
    def _no_overlap(cls, hours: list[OpeningHoursModel]) -> list[OpeningHoursModel]:
        # One period per day is what the CMS can edit.
        if len({period.day for period in hours}) != len(hours):
            raise ValueError("Give each day one opening period.")
        week = 7 * 24 * 60
        periods = []
        for period in hours:
            opens, closes = _minutes(period.open), _minutes(period.close)
            start = period.day * 24 * 60 + opens
            length = (closes - opens) % (24 * 60) or 24 * 60
            periods.append((start, start + length))
        periods.sort()
        for (_, end), (start, _) in zip(periods, periods[1:]):
            if start < end:
                raise ValueError("Opening hours overlap.")
        if periods and periods[-1][1] - week > periods[0][0]:
            raise ValueError("Opening hours overlap.")
        return hours

    @model_validator(mode="after")
    def _hours_when_open(self) -> "OrderingSettingsModel":
        if self.accepts_orders and not self.hours:
            raise ValueError("Add opening hours before accepting orders.")
        return self

    def to_settings(self) -> OrderingSettings:
        return OrderingSettings(
            accepts_orders=self.accepts_orders,
            tax_rate_percent=Decimal(self.tax_rate_percent),
            prep_minutes=self.prep_minutes,
            hours=[OpeningHours(p.day, p.open, p.close) for p in self.hours],
        )

    @classmethod
    def from_settings(cls, settings: OrderingSettings) -> "OrderingSettingsModel":
        return cls(
            accepts_orders=settings.accepts_orders,
            tax_rate_percent=f"{settings.tax_rate_percent:f}",
            prep_minutes=settings.prep_minutes,
            hours=[OpeningHoursModel(**vars(period)) for period in settings.hours],
        )


class RestaurantOrderingResponse(_ApiModel):
    restaurant_id: str
    restaurant_name: str
    timezone: str
    # Null until an admin has saved settings.
    settings: OrderingSettingsModel | None


def _minutes(value: str) -> int:
    moment = time.fromisoformat(value)
    return moment.hour * 60 + moment.minute
