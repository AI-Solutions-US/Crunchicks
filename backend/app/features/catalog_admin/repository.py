"""D1 adapter for editing single restaurants, products, and prices.

Every write is one atomic batch built the same way:

1. A guarded change: it applies only if the data is still what the admin last
   saw (same `updated_at`, release still published, product ID still free).
2. The audit event, written only if step 1 changed a row (`changes() = 1`).
3. Dependent statements, each run only if that audit event exists.

Afterwards the repository looks the audit event up: present means saved,
absent means nothing was written and the caller reports a conflict.
"""

from __future__ import annotations

from collections.abc import Iterator, Sequence
from datetime import datetime, timezone
from decimal import Decimal
import json
from typing import Any
import uuid

from app.core.audit import audit_statement
from app.db.d1 import D1Database, Row, Statement
from app.features.catalog_admin.models import (
    Price,
    PriceChange,
    Product,
    Release,
    Restaurant,
    RestaurantFields,
)
from app.features.catalog_import.repository import _chunks as json_chunks
from app.features.catalog_import.rules import (
    CURRENCY,
    SCOPE_ID,
    hours_document,
    hours_text,
)
from app.features.shared_choices.lists import ChoiceList, Lists, with_lists
from app.features.shared_choices.repository import load_lists

_COMMITTED = "EXISTS (SELECT 1 FROM audit_events WHERE id = ?)"
_PUBLISHED = (
    "EXISTS (SELECT 1 FROM catalog_releases WHERE id = ? AND status = 'published')"
)
_RESTAURANT_SELECT = (
    "SELECT restaurants.*, restaurant_catalogs.active_release_id "
    "FROM restaurants LEFT JOIN restaurant_catalogs "
    "ON restaurant_catalogs.restaurant_id = restaurants.id"
)


def now_text() -> str:
    return datetime.now(timezone.utc).isoformat()


class D1CatalogAdminRepository:
    def __init__(self, database: D1Database) -> None:
        self._database = database

    # --- Reads -------------------------------------------------------------

    async def active_release(self) -> Release | None:
        row = await self._database.fetch_one(
            "SELECT id, categories_json FROM catalog_releases "
            "WHERE scope_id = ? AND status = 'published' ORDER BY version DESC LIMIT 1",
            SCOPE_ID,
        )
        if row is None:
            return None
        return Release(
            id=row["id"],
            categories=json.loads(row["categories_json"]),
            categories_json=row["categories_json"],
        )

    async def list_products(self, release_id: str) -> list[Product]:
        rows = await self._database.fetch_all(
            "SELECT * FROM catalog_products WHERE release_id = ? "
            "ORDER BY display_order ASC, product_id ASC",
            release_id,
        )
        lists = await self.shared_lists()
        return [_to_product(row, lists) for row in rows]

    async def get_product(self, release_id: str, product_id: str) -> Product | None:
        row = await self._database.fetch_one(
            "SELECT * FROM catalog_products WHERE release_id = ? AND product_id = ?",
            release_id,
            product_id,
        )
        return _to_product(row, await self.shared_lists()) if row is not None else None

    async def shared_lists(self) -> dict[str, ChoiceList]:
        return await load_lists(self._database)

    async def list_restaurants(self) -> list[Restaurant]:
        rows = await self._database.fetch_all(
            f"{_RESTAURANT_SELECT} ORDER BY restaurants.name, restaurants.id"
        )
        return [_to_restaurant(row) for row in rows]

    async def get_restaurant(self, restaurant_id: str) -> Restaurant | None:
        row = await self._database.fetch_one(
            f"{_RESTAURANT_SELECT} WHERE restaurants.id = ?", restaurant_id
        )
        return _to_restaurant(row) if row is not None else None

    async def list_prices(self, restaurant_id: str, release_id: str) -> list[Price]:
        rows = await self._database.fetch_all(
            "SELECT product_id, variant_id, price_amount, availability_json "
            "FROM restaurant_menu_entries WHERE restaurant_id = ? AND release_id = ?",
            restaurant_id,
            release_id,
        )
        return [
            Price(
                product_id=row["product_id"],
                variant_id=row["variant_id"],
                amount=Decimal(row["price_amount"]),
                available=_available(row["availability_json"]),
            )
            for row in rows
        ]

    async def restaurants_selling(self, release_id: str, product_id: str) -> list[str]:
        rows = await self._database.fetch_all(
            "SELECT DISTINCT restaurant_id FROM restaurant_menu_entries "
            "WHERE release_id = ? AND product_id = ? ORDER BY restaurant_id",
            release_id,
            product_id,
        )
        return [row["restaurant_id"] for row in rows]

    # --- Products ----------------------------------------------------------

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
    ) -> bool:
        event_id = uuid.uuid4().hex
        guard = f"{_PUBLISHED} AND NOT EXISTS (SELECT 1 FROM catalog_products " \
            "WHERE release_id = ? AND product_id = ?)"
        params: list[Any] = [release.id, release.id, product.product_id]
        if new_categories is not None:
            guard += " AND (SELECT categories_json FROM catalog_releases WHERE id = ?) = ?"
            params += [release.id, release.categories_json]
        statements = [
            Statement(
                "INSERT INTO catalog_products (release_id, product_id, name, description, "
                "category_ids_json, display_order, status, variants_json, updated_at) "
                f"SELECT ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE {guard}",
                (*_product_values(release.id, product), *params),
            ),
            _audit(
                "product.created", actor_id, "product", product.product_id, summary,
                event_id, Statement("changes() = 1"),
            ),
        ]
        if new_categories is not None:
            statements.append(_categories_update(release.id, new_categories, event_id))
        statements += _price_statements(release.id, prices, restaurant_ids, event_id)
        return await self._commit(statements, event_id)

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
    ) -> bool:
        event_id = uuid.uuid4().hex
        guard = f"release_id = ? AND product_id = ? AND updated_at = ? AND {_PUBLISHED}"
        params: list[Any] = [release.id, product.product_id, expected_updated_at, release.id]
        if new_categories is not None:
            guard += " AND (SELECT categories_json FROM catalog_releases WHERE id = ?) = ?"
            params += [release.id, release.categories_json]
        statements = [
            Statement(
                "UPDATE catalog_products SET name = ?, description = ?, "
                "category_ids_json = ?, display_order = ?, status = ?, variants_json = ?, "
                f"updated_at = ? WHERE {guard}",
                (
                    product.name,
                    product.description,
                    _json([product.category_id]),
                    product.display_order,
                    product.status,
                    _json(product.variants),
                    product.updated_at,
                    *params,
                ),
            ),
            _audit(
                action, actor_id, "product", product.product_id, summary,
                event_id, Statement("changes() = 1"),
            ),
        ]
        if new_categories is not None:
            statements.append(_categories_update(release.id, new_categories, event_id))
        statements += _price_statements(release.id, prices, restaurant_ids, event_id)
        return await self._commit(statements, event_id)

    # --- Prices ------------------------------------------------------------

    async def set_prices(
        self,
        *,
        release_id: str,
        prices: Sequence[PriceChange],
        restaurant_ids: Sequence[str],
        actor_id: str,
        summary: dict[str, Any],
        resource_id: str | None,
    ) -> bool:
        event_id = uuid.uuid4().hex
        statements = [
            _audit(
                "prices.changed", actor_id, "restaurant", resource_id, summary,
                event_id, Statement(_PUBLISHED, (release_id,)),
            ),
            *_price_statements(release_id, prices, restaurant_ids, event_id),
        ]
        return await self._commit(statements, event_id)

    # --- Restaurants -------------------------------------------------------

    async def create_restaurant(
        self,
        *,
        restaurant_id: str,
        fields: RestaurantFields,
        copy_menu_from: str | None,
        release_id: str | None,
        actor_id: str,
        summary: dict[str, Any],
    ) -> bool:
        event_id = uuid.uuid4().hex
        now = now_text()
        statements = [
            Statement(
                "INSERT INTO restaurants (id, name, status, address_line, city, state, "
                "postal_code, country, timezone, latitude, longitude, hours_json, "
                "service_modes_json, created_at, updated_at) "
                "SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? "
                "WHERE NOT EXISTS (SELECT 1 FROM restaurants WHERE id = ?)",
                (restaurant_id, *_restaurant_values(fields), now, now, restaurant_id),
            ),
            _audit(
                "restaurant.created", actor_id, "restaurant", restaurant_id, summary,
                event_id, Statement("changes() = 1"),
            ),
        ]
        if copy_menu_from is not None:
            statements += [
                Statement(
                    "INSERT INTO restaurant_catalogs "
                    "(restaurant_id, active_release_id, updated_at) "
                    "SELECT ?, active_release_id, ? FROM restaurant_catalogs "
                    f"WHERE restaurant_id = ? AND {_COMMITTED}",
                    (restaurant_id, now, copy_menu_from, event_id),
                ),
                Statement(
                    "INSERT INTO restaurant_menu_entries (restaurant_id, release_id, "
                    "product_id, variant_id, price_amount, currency, availability_json, "
                    "fulfillment_modes_json, effective_from, effective_to, updated_at) "
                    "SELECT ?, e.release_id, e.product_id, e.variant_id, e.price_amount, "
                    "e.currency, e.availability_json, ?, e.effective_from, "
                    "e.effective_to, ? FROM restaurant_menu_entries e "
                    "JOIN restaurant_catalogs c ON c.restaurant_id = e.restaurant_id "
                    "AND c.active_release_id = e.release_id "
                    f"WHERE e.restaurant_id = ? AND {_COMMITTED}",
                    (
                        restaurant_id,
                        _json(fields.service_modes),
                        now,
                        copy_menu_from,
                        event_id,
                    ),
                ),
            ]
        elif release_id is not None:
            statements.append(
                Statement(
                    "INSERT INTO restaurant_catalogs "
                    "(restaurant_id, active_release_id, updated_at) "
                    f"SELECT ?, ?, ? WHERE {_COMMITTED}",
                    (restaurant_id, release_id, now, event_id),
                )
            )
        return await self._commit(statements, event_id)

    async def update_restaurant(
        self,
        *,
        restaurant_id: str,
        fields: RestaurantFields,
        expected_updated_at: str,
        actor_id: str,
        summary: dict[str, Any],
    ) -> bool:
        event_id = uuid.uuid4().hex
        statements = [
            Statement(
                "UPDATE restaurants SET name = ?, status = ?, address_line = ?, city = ?, "
                "state = ?, postal_code = ?, country = ?, timezone = ?, latitude = ?, "
                "longitude = ?, hours_json = ?, service_modes_json = ?, updated_at = ? "
                "WHERE id = ? AND updated_at = ?",
                (
                    *_restaurant_values(fields),
                    now_text(),
                    restaurant_id,
                    expected_updated_at,
                ),
            ),
            _audit(
                "restaurant.updated", actor_id, "restaurant", restaurant_id, summary,
                event_id, Statement("changes() = 1"),
            ),
            # Menu entries carry a copy of the restaurant's pickup/delivery modes.
            Statement(
                "UPDATE restaurant_menu_entries SET fulfillment_modes_json = ? "
                f"WHERE restaurant_id = ? AND {_COMMITTED}",
                (_json(fields.service_modes), restaurant_id, event_id),
            ),
        ]
        return await self._commit(statements, event_id)

    # --- Helpers -----------------------------------------------------------

    async def _commit(self, statements: list[Statement], event_id: str) -> bool:
        await self._database.run_batch(statements)
        row = await self._database.fetch_one(
            "SELECT 1 AS saved FROM audit_events WHERE id = ?", event_id
        )
        return row is not None


def _audit(
    action: str,
    actor_id: str,
    resource_type: str,
    resource_id: str | None,
    summary: dict[str, Any],
    event_id: str,
    condition: Statement,
) -> Statement:
    return audit_statement(
        action,
        actor_id=actor_id,
        resource_type=resource_type,
        resource_id=resource_id,
        summary=summary,
        event_id=event_id,
        condition=condition,
    )


def _categories_update(
    release_id: str, categories: list[dict[str, Any]], event_id: str
) -> Statement:
    return Statement(
        f"UPDATE catalog_releases SET categories_json = ? WHERE id = ? AND {_COMMITTED}",
        (_json(categories), release_id, event_id),
    )


def _price_statements(
    release_id: str,
    prices: Sequence[PriceChange],
    restaurant_ids: Sequence[str],
    event_id: str,
) -> Iterator[Statement]:
    """Upsert prices for every restaurant and put those restaurants on the release."""

    if not prices or not restaurant_ids:
        return
    now = now_text()
    rows = (
        [
            restaurant_id,
            price.product_id,
            price.variant_id,
            f"{price.amount:.2f}",
            _json({"available": price.available}),
        ]
        for restaurant_id in restaurant_ids
        for price in prices
    )
    for chunk in json_chunks(rows):
        yield Statement(
            "INSERT INTO restaurant_menu_entries (restaurant_id, release_id, product_id, "
            "variant_id, price_amount, currency, availability_json, "
            "fulfillment_modes_json, updated_at) "
            "SELECT json_extract(value, '$[0]'), ?, json_extract(value, '$[1]'), "
            "json_extract(value, '$[2]'), json_extract(value, '$[3]'), ?, "
            "json_extract(value, '$[4]'), "
            "(SELECT service_modes_json FROM restaurants "
            "WHERE id = json_extract(value, '$[0]')), ? "
            f"FROM json_each(?) WHERE {_COMMITTED} "
            "ON CONFLICT (restaurant_id, release_id, variant_id) DO UPDATE SET "
            "price_amount = excluded.price_amount, "
            "availability_json = excluded.availability_json, "
            "updated_at = excluded.updated_at",
            (release_id, CURRENCY, now, chunk, event_id),
        )
    # A restaurant with prices on this release serves its menu from it.
    yield Statement(
        "INSERT INTO restaurant_catalogs (restaurant_id, active_release_id, updated_at) "
        f"SELECT value, ?, ? FROM json_each(?) WHERE {_COMMITTED} "
        "ON CONFLICT (restaurant_id) DO UPDATE SET "
        "active_release_id = excluded.active_release_id, "
        "updated_at = excluded.updated_at "
        "WHERE restaurant_catalogs.active_release_id <> excluded.active_release_id",
        (release_id, now, _json(list(restaurant_ids)), event_id),
    )


def _product_values(release_id: str, product: Product) -> tuple[Any, ...]:
    return (
        release_id,
        product.product_id,
        product.name,
        product.description,
        _json([product.category_id]),
        product.display_order,
        product.status,
        _json(product.variants),
        product.updated_at,
    )


def _restaurant_values(fields: RestaurantFields) -> tuple[Any, ...]:
    return (
        fields.name,
        fields.status,
        fields.address_line,
        fields.city,
        fields.state,
        fields.postal_code,
        fields.country,
        fields.timezone,
        fields.latitude,
        fields.longitude,
        _json(hours_document(fields.hours_text)),
        _json(fields.service_modes),
    )


def _to_product(row: Row, lists: Lists) -> Product:
    category_ids = json.loads(row["category_ids_json"] or "[]")
    return Product(
        product_id=row["product_id"],
        name=row["name"],
        description=row["description"] or "",
        category_id=category_ids[0] if category_ids else "",
        display_order=int(row["display_order"]),
        status=row["status"],
        variants=with_lists(json.loads(row["variants_json"] or "[]"), lists),
        updated_at=row["updated_at"],
    )


def _to_restaurant(row: Row) -> Restaurant:
    return Restaurant(
        id=row["id"],
        name=row["name"],
        status=row["status"],
        address_line=row["address_line"],
        city=row["city"],
        state=row["state"],
        postal_code=row["postal_code"],
        country=row["country"],
        timezone=row["timezone"],
        latitude=row["latitude"],
        longitude=row["longitude"],
        hours_text=hours_text(row["hours_json"]),
        service_modes=json.loads(row["service_modes_json"] or "[]"),
        updated_at=row["updated_at"],
        active_release_id=row.get("active_release_id"),
    )


def _available(availability_json: str | None) -> bool:
    """The availability flag, read the way `MenuService._entry_available` does."""

    availability = json.loads(availability_json or "{}")
    if "available" in availability:
        return bool(availability["available"])
    if "isAvailable" in availability:
        return bool(availability["isAvailable"])
    if isinstance(availability.get("status"), str):
        return availability["status"] in {"active", "available", "in_stock"}
    return True


def _json(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))
