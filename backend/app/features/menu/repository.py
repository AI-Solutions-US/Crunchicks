from __future__ import annotations

import json
from typing import Any

from app.db.d1 import D1Database, Row
from app.features.menu.models import (
    ActiveCatalogRecord,
    MenuEntryRecord,
    ProductRecord,
    ReleaseRecord,
)


class D1MenuRepository:
    """Cloudflare D1 adapter for restaurant menus and catalog releases."""

    def __init__(self, database: D1Database) -> None:
        self._database = database

    async def restaurant_exists(self, restaurant_id: str) -> bool:
        row = await self._database.fetch_one(
            "SELECT 1 AS found FROM restaurants WHERE id = ?", restaurant_id
        )
        return row is not None

    async def get_active_catalog(
        self,
        restaurant_id: str,
    ) -> ActiveCatalogRecord | None:
        row = await self._database.fetch_one(
            "SELECT active_release_id, updated_at FROM restaurant_catalogs "
            "WHERE restaurant_id = ?",
            restaurant_id,
        )
        if row is None:
            return None
        return ActiveCatalogRecord(
            active_release_id=row["active_release_id"],
            updated_at=row["updated_at"],
        )

    async def get_release(self, release_id: str) -> ReleaseRecord | None:
        row = await self._database.fetch_one(
            "SELECT * FROM catalog_releases WHERE id = ?", release_id
        )
        if row is None:
            return None
        return ReleaseRecord(
            id=row["id"],
            scope_id=row["scope_id"],
            version=row["version"],
            status=row["status"],
            categories=_json(row["categories_json"], []),
            created_at=row["created_at"],
            published_at=row["published_at"],
        )

    async def list_products(self, release_id: str) -> list[ProductRecord]:
        rows = await self._database.fetch_all(
            "SELECT * FROM catalog_products WHERE release_id = ? AND status = 'active' "
            "ORDER BY display_order ASC, product_id ASC",
            release_id,
        )
        return [_to_product(row) for row in rows]

    async def get_product(
        self,
        release_id: str,
        product_id: str,
    ) -> ProductRecord | None:
        row = await self._database.fetch_one(
            "SELECT * FROM catalog_products "
            "WHERE release_id = ? AND product_id = ? AND status = 'active'",
            release_id,
            product_id,
        )
        return _to_product(row) if row is not None else None

    async def list_entries(
        self,
        restaurant_id: str,
        release_id: str,
    ) -> list[MenuEntryRecord]:
        rows = await self._database.fetch_all(
            "SELECT * FROM restaurant_menu_entries "
            "WHERE restaurant_id = ? AND release_id = ?",
            restaurant_id,
            release_id,
        )
        return [_to_entry(row) for row in rows]


def _json(value: Any, default: Any) -> Any:
    if value is None or value == "":
        return default
    return json.loads(value)


def _to_product(row: Row) -> ProductRecord:
    return ProductRecord.model_validate(
        {
            "releaseId": row["release_id"],
            "productId": row["product_id"],
            "name": row["name"],
            "description": row["description"],
            "mediaRefs": _json(row["media_refs_json"], []),
            "categoryIds": _json(row["category_ids_json"], []),
            "displayOrder": row["display_order"],
            "status": row["status"],
            "variants": _json(row["variants_json"], []),
            "updatedAt": row["updated_at"],
        }
    )


def _to_entry(row: Row) -> MenuEntryRecord:
    return MenuEntryRecord.model_validate(
        {
            "restaurantId": row["restaurant_id"],
            "releaseId": row["release_id"],
            "productId": row["product_id"],
            "variantId": row["variant_id"],
            "price": {"amount": row["price_amount"], "currency": row["currency"]},
            "availability": _json(row["availability_json"], {}),
            "fulfillmentModes": _json(row["fulfillment_modes_json"], []),
            "effectiveFrom": row["effective_from"],
            "effectiveTo": row["effective_to"],
            "updatedAt": row["updated_at"],
        }
    )
