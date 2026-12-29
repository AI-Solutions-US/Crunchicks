from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from decimal import Decimal
from typing import Any, Literal

OrderStatus = Literal["received", "preparing", "ready", "completed", "cancelled"]

ACTIVE_STATUSES: tuple[OrderStatus, ...] = ("received", "preparing", "ready")
NEXT_STATUSES: dict[OrderStatus, tuple[OrderStatus, ...]] = {
    "received": ("preparing", "cancelled"),
    "preparing": ("ready", "cancelled"),
    "ready": ("completed", "cancelled"),
    "completed": (),
    "cancelled": (),
}


@dataclass(frozen=True)
class OpeningHours:
    """One opening period. `close` at or before `open` means the next day."""

    day: int  # Monday is 0
    open: str  # "10:30"
    close: str


@dataclass(frozen=True)
class OrderingSettings:
    accepts_orders: bool
    tax_rate_percent: Decimal
    prep_minutes: int
    hours: list[OpeningHours]


@dataclass(frozen=True)
class OrderItem:
    product_id: str
    variant_id: str
    name: str
    variant_name: str | None
    options: list[str]
    quantity: int
    unit_price: Decimal
    line_total: Decimal


@dataclass(frozen=True)
class OrderEvent:
    status: OrderStatus
    occurred_at: int


@dataclass(frozen=True)
class Order:
    id: str
    number: str
    customer_id: str | None
    restaurant_id: str
    restaurant: dict[str, Any]  # name, address, timezone as they were
    status: OrderStatus
    contact_name: str
    contact_phone: str
    ready_at: int
    is_asap: bool
    include_utensils: bool
    items: list[OrderItem]
    currency: str
    subtotal: Decimal
    tax_rate_percent: Decimal
    tax: Decimal
    total: Decimal
    created_at: int
    # What it earns once completed; None for guests and past the daily limit.
    reward_points: int | None = None
    events: list[OrderEvent] = field(default_factory=list)


@dataclass(frozen=True)
class PickupTimes:
    """When an order placed now can be collected today."""

    asap: datetime | None  # None while the restaurant is closed
    slots: list[datetime]
