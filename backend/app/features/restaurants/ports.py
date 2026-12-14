from typing import Protocol

from app.features.restaurants.models import RestaurantPage, RestaurantRecord


class RestaurantRepository(Protocol):
    """Persistence boundary for restaurant discovery and profiles."""

    async def list(
        self,
        *,
        query: str | None,
        mode: str | None,
        limit: int | None,
    ) -> RestaurantPage: ...

    async def get(self, restaurant_id: str) -> RestaurantRecord | None: ...
