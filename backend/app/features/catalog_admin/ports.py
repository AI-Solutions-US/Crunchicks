from __future__ import annotations

from collections.abc import Sequence
from typing import Any, Protocol

from app.features.catalog_admin.models import (
    Price,
    PriceChange,
    Product,
    Release,
    Restaurant,
    RestaurantFields,
)
from app.features.shared_choices.lists import Lists


class CatalogAdminRepository(Protocol):
    """Writes return False when nothing was saved because the data changed."""

    async def active_release(self) -> Release | None: ...

    async def list_products(self, release_id: str) -> list[Product]: ...

    async def get_product(self, release_id: str, product_id: str) -> Product | None: ...

    async def shared_lists(self) -> Lists: ...

    async def list_restaurants(self) -> list[Restaurant]: ...

    async def get_restaurant(self, restaurant_id: str) -> Restaurant | None: ...

    async def list_prices(self, restaurant_id: str, release_id: str) -> list[Price]: ...

    async def restaurants_selling(self, release_id: str, product_id: str) -> list[str]: ...

    async def create_product(
        self,
        *,
        release: Release,
        product: Product,
        new_categories: list[dict[str, Any]] | None,
        prices: Sequence[PriceChange],
        restaurant_ids: Sequence[str],
        actor_id: str,
        summary: dict[str, Any],
    ) -> bool: ...

    async def update_product(
        self,
        *,
        release: Release,
        product: Product,
        expected_updated_at: str,
        new_categories: list[dict[str, Any]] | None,
        prices: Sequence[PriceChange],
        restaurant_ids: Sequence[str],
        action: str,
        actor_id: str,
        summary: dict[str, Any],
    ) -> bool: ...

    async def set_prices(
        self,
        *,
        release_id: str,
        prices: Sequence[PriceChange],
        restaurant_ids: Sequence[str],
        actor_id: str,
        summary: dict[str, Any],
        resource_id: str | None,
    ) -> bool: ...

    async def create_restaurant(
        self,
        *,
        restaurant_id: str,
        fields: RestaurantFields,
        copy_menu_from: str | None,
        release_id: str | None,
        actor_id: str,
        summary: dict[str, Any],
    ) -> bool: ...

    async def update_restaurant(
        self,
        *,
        restaurant_id: str,
        fields: RestaurantFields,
        expected_updated_at: str,
        actor_id: str,
        summary: dict[str, Any],
    ) -> bool: ...
