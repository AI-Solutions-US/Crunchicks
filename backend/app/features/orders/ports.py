from __future__ import annotations

from typing import Protocol

from app.features.orders.models import Order, OrderingSettings, OrderStatus
from app.features.rewards.points import EarningOffer


class OrderRepository(Protocol):
    async def get_settings(self, restaurant_id: str) -> OrderingSettings | None: ...

    async def save_settings(
        self, restaurant_id: str, settings: OrderingSettings, *, actor_id: str
    ) -> None: ...

    async def count_recent(self, throttle_key: str, since: int) -> int: ...

    async def create(
        self,
        order: Order,
        *,
        idempotency_key: str,
        throttle_key: str,
        offer: EarningOffer | None,
    ) -> None:
        """Store the order once; a repeated key changes nothing."""
        ...

    async def find_by_key(self, idempotency_key: str) -> Order | None: ...

    async def get(self, order_id: str) -> Order | None: ...

    async def list_for_customer(
        self, customer_id: str, *, before: int | None, limit: int
    ) -> list[Order]: ...

    async def list_for_restaurant(
        self, restaurant_id: str, *, active: bool, limit: int
    ) -> list[Order]: ...

    async def change_status(
        self,
        order_id: str,
        *,
        current: OrderStatus,
        new: OrderStatus,
        now: int,
        actor_id: str,
    ) -> None:
        """Move the order only if it still has the `current` status. Completing
        it adds the points it earns."""
        ...
