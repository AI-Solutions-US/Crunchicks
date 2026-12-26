from __future__ import annotations

import json
from typing import Any

from app.db.d1 import D1Database, Row, SqlValue
from app.features.ingredients.models import option_key
from app.features.menu.models import (
    ActiveCatalogRecord,
    IngredientRecord,
    MenuEntryRecord,
    ProductRecord,
    RecipePartRecord,
    RecipeRecord,
    ReleaseRecord,
)
from app.features.photos.models import media_ref
from app.features.shared_choices.lists import Lists, with_lists
from app.features.shared_choices.repository import load_lists

# Photos belong to a product or category ID, whichever release is published.
_PRODUCT_SELECT = (
    "SELECT catalog_products.*, catalog_photos.photo_id, "
    "catalog_photos.alt_text AS photo_alt, catalog_photos.files_json AS photo_files_json, "
    "catalog_photos.ai_made AS photo_ai_made "
    "FROM catalog_products LEFT JOIN catalog_photos "
    "ON target_type = 'product' AND target_id = product_id"
)
_CATEGORY_PHOTOS = (
    "(SELECT json_group_object(target_id, json_object('photo_id', photo_id, "
    "'alt_text', alt_text, 'files', json(files_json), 'ai_made', ai_made)) "
    "FROM catalog_photos WHERE target_type = 'category') AS category_photos_json"
)

# Customers never see a draft.
_INGREDIENT_SELECT = (
    "SELECT food_ingredients.id, food_ingredients.name, kind, drawing, photo_id, files_json, "
    "ai_made, "
)
_INGREDIENT_PHOTO = (
    "LEFT JOIN food_ingredient_photos ON food_ingredient_photos.ingredient_id = "
    "food_ingredients.id AND state = 'approved' "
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
            f"SELECT *, {_CATEGORY_PHOTOS} FROM catalog_releases WHERE id = ?", release_id
        )
        if row is None:
            return None
        return ReleaseRecord(
            id=row["id"],
            scope_id=row["scope_id"],
            version=row["version"],
            status=row["status"],
            categories=_with_photos(
                _json(row["categories_json"], []),
                _json(row["category_photos_json"], {}),
            ),
            created_at=row["created_at"],
            published_at=row["published_at"],
        )

    async def list_products(self, release_id: str) -> list[ProductRecord]:
        """For menu lists, which show no choices, so shared ones are not filled in."""

        rows = await self._database.fetch_all(
            f"{_PRODUCT_SELECT} WHERE release_id = ? AND status = 'active' "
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
            f"{_PRODUCT_SELECT} WHERE release_id = ? AND product_id = ? AND status = 'active'",
            release_id,
            product_id,
        )
        return _to_product(row, await load_lists(self._database)) if row is not None else None

    async def get_products(
        self,
        release_id: str,
        product_ids: list[str],
    ) -> list[ProductRecord]:
        rows = await self._database.fetch_all(
            f"{_PRODUCT_SELECT} WHERE release_id = ? AND status = 'active' "
            "AND product_id IN (SELECT value FROM json_each(?))",
            release_id,
            json.dumps(product_ids),
        )
        lists = await load_lists(self._database)
        return [_to_product(row, lists) for row in rows]

    async def list_entries(
        self,
        restaurant_id: str,
        release_id: str,
        product_ids: list[str] | None = None,
    ) -> list[MenuEntryRecord]:
        sql = (
            "SELECT * FROM restaurant_menu_entries "
            "WHERE restaurant_id = ? AND release_id = ?"
        )
        params: list[SqlValue] = [restaurant_id, release_id]
        if product_ids is not None:
            sql += " AND product_id IN (SELECT value FROM json_each(?))"
            params.append(json.dumps(product_ids))
        rows = await self._database.fetch_all(sql, *params)
        return [_to_entry(row) for row in rows]

    async def option_ingredients(self, option_names: list[str]) -> dict[str, IngredientRecord]:
        if not option_names:
            return {}
        rows = await self._database.fetch_all(
            f"{_INGREDIENT_SELECT} option_key FROM option_ingredients "
            "JOIN food_ingredients ON food_ingredients.id = option_ingredients.ingredient_id "
            f"{_INGREDIENT_PHOTO}"
            "WHERE option_key IN (SELECT value FROM json_each(?))",
            json.dumps(sorted({option_key(name) for name in option_names})),
        )
        return {row["option_key"]: _to_ingredient(row) for row in rows}

    async def get_recipe(self, product_id: str) -> RecipeRecord | None:
        rows = await self._database.fetch_all(
            f"{_INGREDIENT_SELECT} json_extract(part.value, '$.label') AS label, "
            "json_extract(part.value, '$.place') AS place, "
            "json_extract(part.value, '$.optionGroup') AS option_group, "
            "COALESCE(json_extract(part.value, '$.size'), 'normal') AS size, style "
            "FROM product_recipes LEFT JOIN json_each(parts_json) AS part LEFT JOIN food_ingredients "
            "ON food_ingredients.id = json_extract(part.value, '$.ingredientId') "
            f"{_INGREDIENT_PHOTO}"
            "WHERE product_id = ? ORDER BY part.key",
            product_id,
        )
        if not rows:
            return None
        return RecipeRecord(
            style=rows[0]["style"],
            parts=[
                RecipePartRecord(
                    ingredient=_to_ingredient(row) if row["id"] is not None else None,
                    option_group=row["option_group"],
                    label=row["label"],
                    place=row["place"],
                    size=row["size"],
                )
                for row in rows
                if row["id"] is not None or row["option_group"] is not None
            ],
        )


def _json(value: Any, default: Any) -> Any:
    if value is None or value == "":
        return default
    return json.loads(value)


def _to_ingredient(row: Row) -> IngredientRecord:
    files = _json(row["files_json"], [])
    return IngredientRecord(
        id=row["id"],
        name=row["name"],
        kind=row["kind"],
        drawing=row["drawing"],
        files=media_ref(row["photo_id"], row["name"], files)["files"],
        ai_made=bool(row["ai_made"]),
    )


def _product_media(row: Row) -> list[Any]:
    if row["photo_id"] is None:
        return _json(row["media_refs_json"], [])
    files = _json(row["photo_files_json"], [])
    return [media_ref(row["photo_id"], row["photo_alt"], files, row["photo_ai_made"])]


def _with_photos(
    categories: list[dict[str, Any]], photos: dict[str, dict[str, Any]]
) -> list[dict[str, Any]]:
    return [
        {**category, "mediaRefs": [media_ref(**photos[category["id"]])]}
        if category["id"] in photos
        else category
        for category in categories
    ]


def _to_product(row: Row, lists: Lists | None = None) -> ProductRecord:
    return ProductRecord.model_validate(
        {
            "releaseId": row["release_id"],
            "productId": row["product_id"],
            "name": row["name"],
            "description": row["description"],
            "mediaRefs": _product_media(row),
            "categoryIds": _json(row["category_ids_json"], []),
            "displayOrder": row["display_order"],
            "status": row["status"],
            "variants": with_lists(_json(row["variants_json"], []), lists or {}),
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
