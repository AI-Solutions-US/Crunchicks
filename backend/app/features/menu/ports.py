from typing import Protocol

from app.features.menu.models import (
    ActiveCatalogRecord,
    IngredientRecord,
    MenuEntryRecord,
    ProductRecord,
    RecipePartRecord,
    ReleaseRecord,
)


class MenuRepository(Protocol):
    """Persistence boundary for restaurant menus and catalog releases."""

    async def restaurant_exists(self, restaurant_id: str) -> bool: ...

    async def get_active_catalog(
        self,
        restaurant_id: str,
    ) -> ActiveCatalogRecord | None: ...

    async def get_release(self, release_id: str) -> ReleaseRecord | None: ...

    async def list_products(self, release_id: str) -> list[ProductRecord]: ...

    async def get_product(
        self,
        release_id: str,
        product_id: str,
    ) -> ProductRecord | None: ...

    async def get_products(
        self,
        release_id: str,
        product_ids: list[str],
    ) -> list[ProductRecord]: ...

    async def list_entries(
        self,
        restaurant_id: str,
        release_id: str,
        product_ids: list[str] | None = None,
    ) -> list[MenuEntryRecord]:
        """Prices of the whole menu, or of `product_ids` only."""
        ...

    async def option_ingredients(self, option_names: list[str]) -> dict[str, IngredientRecord]:
        """Ingredients linked to these choices, by `option_key`."""
        ...

    async def get_recipe(self, product_id: str) -> list[RecipePartRecord]: ...
