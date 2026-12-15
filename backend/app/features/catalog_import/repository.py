from __future__ import annotations

from collections.abc import Iterable, Iterator
from dataclasses import asdict
from datetime import datetime, timezone
import json
from typing import Any

from app.core.audit import audit_statement
from app.db.d1 import D1Database, Statement
from app.features.catalog_import.models import CurrentState, ImportPlan, ImportSummary
from app.features.catalog_import.parser import CURRENCY

_SCOPE_ID = "global"
# D1 accepts values up to 2 MB; stay well below it.
_CHUNK_BYTES = 800_000


class D1CatalogImportRepository:
    """Writes an import as one atomic D1 batch.

    Rows are passed as JSON arrays and expanded with `json_each`, so thousands
    of rows need only a handful of statements.
    """

    def __init__(self, database: D1Database) -> None:
        self._database = database

    async def load_state(self) -> CurrentState:
        restaurants = await self._database.fetch_all(
            "SELECT id, name, service_modes_json FROM restaurants ORDER BY name, id"
        )
        version = await self._database.fetch_one(
            "SELECT COALESCE(MAX(version), 0) AS latest FROM catalog_releases "
            "WHERE scope_id = ?",
            _SCOPE_ID,
        )
        products = await self._database.fetch_all(
            "SELECT product_id, variants_json FROM catalog_products WHERE release_id = "
            "(SELECT id FROM catalog_releases WHERE scope_id = ? "
            "AND status = 'published' ORDER BY version DESC LIMIT 1)",
            _SCOPE_ID,
        )
        variant_groups: dict[str, list[dict[str, Any]]] = {}
        product_groups: dict[str, list[dict[str, Any]]] = {}
        for product in products:
            for variant in json.loads(product["variants_json"]):
                groups = variant.get("modifierGroups", [])
                variant_groups[variant["variantId"]] = groups
                product_groups.setdefault(product["product_id"], groups)
        return CurrentState(
            restaurants={row["id"]: row["name"] for row in restaurants},
            service_modes={
                row["id"]: json.loads(row["service_modes_json"]) for row in restaurants
            },
            next_version=int(version["latest"] if version else 0) + 1,
            variant_groups=variant_groups,
            product_groups=product_groups,
        )

    async def apply(
        self, plan: ImportPlan, summary: ImportSummary, *, actor_id: str
    ) -> str | None:
        now = datetime.now(timezone.utc).isoformat()
        statements = list(_restaurant_statements(plan, now))
        release_id = None
        if plan.menu is not None:
            release_id = f"import-v{plan.version}"
            statements += _menu_statements(plan, release_id, now)
        statements.append(
            audit_statement(
                "catalog.imported",
                actor_id=actor_id,
                resource_type="catalog_release" if release_id else "restaurants",
                resource_id=release_id,
                summary=asdict(summary),
            )
        )
        await self._database.run_batch(statements)
        return release_id


def _restaurant_statements(plan: ImportPlan, now: str) -> Iterator[Statement]:
    if plan.remove_restaurant_ids:
        yield Statement(
            "DELETE FROM restaurants WHERE id IN (SELECT value FROM json_each(?))",
            (json.dumps(plan.remove_restaurant_ids),),
        )
    rows = (
        [
            r.id,
            r.name,
            r.status,
            r.address_line,
            r.city,
            r.state,
            r.postal_code,
            r.country,
            r.timezone,
            r.latitude,
            r.longitude,
            _json(
                [{"label": "orderAheadHours", "display": r.hours}] if r.hours else []
            ),
            _json(r.service_modes),
            now,
            now,
        ]
        for r in plan.restaurants
    )
    yield from _insert(
        "restaurants",
        "id, name, status, address_line, city, state, postal_code, country, timezone, "
        "latitude, longitude, hours_json, service_modes_json, created_at, updated_at",
        rows,
        conflict="ON CONFLICT (id) DO UPDATE SET name = excluded.name, "
        "status = excluded.status, address_line = excluded.address_line, "
        "city = excluded.city, state = excluded.state, "
        "postal_code = excluded.postal_code, country = excluded.country, "
        "timezone = excluded.timezone, latitude = excluded.latitude, "
        "longitude = excluded.longitude, hours_json = excluded.hours_json, "
        "service_modes_json = excluded.service_modes_json, "
        "updated_at = excluded.updated_at",
    )
    if plan.restaurants and plan.menu is None:
        # Current prices carry a copy of the restaurant's pickup/delivery modes.
        yield Statement(
            "UPDATE restaurant_menu_entries SET fulfillment_modes_json = "
            "(SELECT service_modes_json FROM restaurants r WHERE r.id = restaurant_id) "
            "WHERE restaurant_id IN (SELECT value FROM json_each(?)) "
            "AND fulfillment_modes_json <> "
            "(SELECT service_modes_json FROM restaurants r WHERE r.id = restaurant_id)",
            (json.dumps([r.id for r in plan.restaurants]),),
        )


def _menu_statements(plan: ImportPlan, release_id: str, now: str) -> Iterator[Statement]:
    assert plan.menu is not None
    categories = [
        {"id": category_id, "name": name, "displayOrder": index}
        for index, (category_id, name) in enumerate(plan.menu.categories.items(), 1)
    ]
    yield Statement(
        "INSERT INTO catalog_releases "
        "(id, scope_id, version, status, categories_json, created_at, published_at) "
        "VALUES (?, ?, ?, 'published', ?, ?, ?)",
        (release_id, _SCOPE_ID, plan.version, _json(categories), now, now),
    )
    yield from _insert(
        "catalog_products",
        "release_id, product_id, name, description, category_ids_json, "
        "display_order, status, variants_json, updated_at",
        (
            [
                release_id,
                product.id,
                product.name,
                product.description,
                _json([product.category_id]),
                index,
                "active",
                _json(
                    [
                        {
                            "variantId": variant.id,
                            "name": variant.name,
                            "sku": variant.id,
                            "status": "active",
                            "allergens": [],
                            "modifierGroups": [
                                {**group, "displayOrder": order}
                                for order, group in enumerate(variant.modifier_groups)
                            ],
                            "recommendations": [],
                        }
                        for variant in product.variants.values()
                    ]
                ),
                now,
            ]
            for index, product in enumerate(plan.menu.products.values())
        ),
    )
    yield from _insert(
        "restaurant_menu_entries",
        "restaurant_id, release_id, product_id, variant_id, price_amount, currency, "
        "availability_json, fulfillment_modes_json, updated_at",
        (
            [
                entry.restaurant_id,
                release_id,
                entry.product_id,
                entry.variant_id,
                str(entry.price.amount),
                CURRENCY,
                _json({"available": entry.price.available}),
                _json(plan.service_modes[entry.restaurant_id]),
                now,
            ]
            for entry in plan.entries
        ),
    )
    yield from _insert(
        "restaurant_catalogs",
        "restaurant_id, active_release_id, updated_at",
        ([restaurant_id, release_id, now] for restaurant_id in plan.menu_restaurant_ids),
        conflict="ON CONFLICT (restaurant_id) DO UPDATE SET "
        "active_release_id = excluded.active_release_id, "
        "updated_at = excluded.updated_at",
    )
    # Earlier menus stay in the database, unused, as history.
    yield Statement(
        "UPDATE catalog_releases SET status = 'retired' "
        "WHERE scope_id = ? AND status = 'published' AND id <> ?",
        (_SCOPE_ID, release_id),
    )


def _insert(
    table: str, columns: str, rows: Iterable[list[Any]], *, conflict: str = ""
) -> Iterator[Statement]:
    """`INSERT` statements for `rows`; table and columns are code, not input."""

    width = len(columns.split(","))
    values = ", ".join(f"json_extract(value, '$[{i}]')" for i in range(width))
    # `WHERE true` keeps SQLite from reading ON CONFLICT as a join condition.
    sql = (
        f"INSERT INTO {table} ({columns}) "
        f"SELECT {values} FROM json_each(?) WHERE true {conflict}"
    ).strip()
    for chunk in _chunks(rows):
        yield Statement(sql, (chunk,))


def _chunks(rows: Iterable[list[Any]]) -> Iterator[str]:
    parts: list[str] = []
    size = 0
    for row in rows:
        part = _json(row)
        length = len(part.encode("utf-8"))
        if parts and size + length > _CHUNK_BYTES:
            yield f"[{','.join(parts)}]"
            parts, size = [], 0
        parts.append(part)
        size += length
    if parts:
        yield f"[{','.join(parts)}]"


def _json(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))
