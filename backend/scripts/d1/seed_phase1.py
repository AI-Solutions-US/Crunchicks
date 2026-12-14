"""Seed the Phase 1 DEMO restaurants, catalog release, and store menus into D1.

The input is the research draft transcribed from client-provided menu images:
docs/features/menu/backend/database/client-menu-seed-draft.json. It is demo
data for functional testing, NOT a client-approved production catalog.

Usage (from backend/):

    python -m scripts.d1.seed_phase1 --dry-run
        Build and report the seed; write nothing.

    python -m scripts.d1.seed_phase1
        Apply pending migrations, then write the seed to CRUNCHICKS_D1_MODE
        (the local SQLite file by default, or remote D1 over the HTTP API).

    python -m scripts.d1.seed_phase1 --emit-sql build/phase1-seed.sql
        Write the seed as a SQL file for wrangler, e.g.
        npx wrangler d1 migrations apply crunchicks_binding --remote
        npx wrangler d1 execute crunchicks_binding --remote --file build/phase1-seed.sql

The seed is idempotent: it upserts the demo stores, release, and catalog
pointers, and replaces the demo release's products and the demo stores' menu
entries, so reruns never accumulate stale rows. It touches no other data.
"""

from __future__ import annotations

import argparse
import asyncio
from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal
import json
import logging
from pathlib import Path
import re
from typing import Any
import unicodedata

from app.core.config import Settings
from app.db.d1 import D1Database, SqlValue, Statement
from app.db.migrations import apply_migrations

logger = logging.getLogger(__name__)

REPO_ROOT = Path(__file__).resolve().parents[3]
DEFAULT_DRAFT = (
    REPO_ROOT
    / "docs"
    / "features"
    / "menu"
    / "backend"
    / "database"
    / "client-menu-seed-draft.json"
)
# Inside the Docker image docs/ is not copied; Compose mounts the draft here.
CONTAINER_DRAFT = Path("/seed/client-menu-seed-draft.json")
DEMO_RELEASE_ID = "phase1-demo-v1"
DEMO_SCOPE_ID = "global"
DEMO_VERSION = 1
CURRENCY = "USD"
SEED_TIMESTAMP = datetime(2026, 12, 12, tzinfo=timezone.utc).isoformat()
# Where the draft keeps conflicting prices, prefer the designed menu boards.
DESIGNED_EVIDENCE_IDS = {"client-image-4", "client-image-5", "client-image-6"}

# Demo stores. Addresses/coordinates are illustrative demo values, not
# client-confirmed restaurant inventory.
DEMO_STORES: tuple[dict[str, Any], ...] = (
    {
        "id": "7th-ave",
        "name": "Crunchicks 7th Ave",
        "addressLine": "358 7th Ave",
        "city": "New York",
        "state": "NY",
        "postalCode": "10001",
        "country": "US",
        "latitude": 40.7506,
        "longitude": -73.9897,
        "status": "closed",
        "orderAheadHours": "10:30 AM - 11:00 PM EST",
        "serviceModes": ["pickup", "delivery"],
    },
    {
        "id": "w-40th",
        "name": "Crunchicks W 40th St",
        "addressLine": "240 W 40th St",
        "city": "New York",
        "state": "NY",
        "postalCode": "10018",
        "country": "US",
        "latitude": 40.7545,
        "longitude": -73.9911,
        "status": "closed",
        "orderAheadHours": "10:30 AM - 4:00 AM EST",
        "serviceModes": ["pickup", "delivery"],
    },
    {
        "id": "astoria",
        "name": "Crunchicks Broadway Astoria",
        "addressLine": "29-13 Broadway",
        "city": "Astoria",
        "state": "NY",
        "postalCode": "11102",
        "country": "US",
        "latitude": 40.7644,
        "longitude": -73.9293,
        "status": "closed",
        "orderAheadHours": "10:30 AM - 11:00 PM EST",
        "serviceModes": ["pickup", "delivery"],
    },
)


@dataclass(frozen=True)
class ProductSeed:
    record: dict[str, Any]
    prices: dict[str, Decimal]


@dataclass(frozen=True)
class SeedPayload:
    restaurants: list[dict[str, Any]]
    release: dict[str, Any]
    products: list[dict[str, Any]]
    entries: list[dict[str, Any]]
    catalogs: list[dict[str, Any]]
    skipped: list[str]


# ---------------------------------------------------------------------------
# Draft -> provider-neutral seed records
# ---------------------------------------------------------------------------


def load_draft(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as handle:
        payload = json.load(handle)
    if not isinstance(payload, dict):
        raise ValueError("Seed draft must be a JSON object")
    return payload


def build_seed(draft: dict[str, Any]) -> SeedPayload:
    raw_categories = draft.get("categories")
    raw_products = draft.get("products")
    raw_sauces = draft.get("signatureSauces")
    if not isinstance(raw_categories, list) or not raw_categories:
        raise ValueError("Seed draft must contain categories")
    if not isinstance(raw_products, list) or not raw_products:
        raise ValueError("Seed draft must contain products")
    if not isinstance(raw_sauces, list):
        raw_sauces = []

    category_records = [c for c in raw_categories if isinstance(c, dict)]
    category_ids = {
        str(c["categoryId"]) for c in category_records if c.get("categoryId")
    }
    categories = [
        {
            "id": str(c["categoryId"]),
            "name": str(c["name"]),
            "displayOrder": int(c["displayOrder"]),
        }
        for c in sorted(
            category_records, key=lambda c: int(c.get("displayOrder", 0))
        )
    ]

    products: list[ProductSeed] = []
    skipped: list[str] = []
    seen_product_ids: set[str] = set()
    for index, product in enumerate(raw_products):
        if not isinstance(product, dict):
            continue
        product_id = str(product.get("productId", ""))
        if product.get("categoryId") not in category_ids:
            skipped.append(f"{product_id or 'unknown'}: unknown category")
            continue
        if product_id in seen_product_ids:
            skipped.append(f"{product_id}: duplicate product ID")
            continue
        product_seed = _build_product(product, index=index, sauces=raw_sauces)
        if product_seed is None:
            skipped.append(f"{product_id}: no priced variant")
            continue
        seen_product_ids.add(product_id)
        products.append(product_seed)

    if not products:
        raise ValueError("Seed draft did not produce any priced products")

    _require_unique_variant_ids(products)

    restaurants = [_build_restaurant(store) for store in DEMO_STORES]
    entries = [
        {
            "restaurantId": store["id"],
            "releaseId": DEMO_RELEASE_ID,
            "productId": product.record["productId"],
            "variantId": variant_id,
            "price": {"amount": price, "currency": CURRENCY},
            "availability": {"available": True},
            "fulfillmentModes": list(store["serviceModes"]),
            "updatedAt": SEED_TIMESTAMP,
        }
        for store in DEMO_STORES
        for product in products
        for variant_id, price in product.prices.items()
    ]
    catalogs = [
        {
            "restaurantId": store["id"],
            "activeReleaseId": DEMO_RELEASE_ID,
            "updatedAt": SEED_TIMESTAMP,
        }
        for store in DEMO_STORES
    ]
    release = {
        "id": DEMO_RELEASE_ID,
        "scopeId": DEMO_SCOPE_ID,
        "version": DEMO_VERSION,
        "status": "published",
        "categories": categories,
        "createdAt": SEED_TIMESTAMP,
        "publishedAt": SEED_TIMESTAMP,
    }
    return SeedPayload(
        restaurants=restaurants,
        release=release,
        products=[product.record for product in products],
        entries=entries,
        catalogs=catalogs,
        skipped=skipped,
    )


def select_observation(observations: object) -> dict[str, Any] | None:
    if not isinstance(observations, list):
        return None
    candidates = [
        o for o in observations if isinstance(o, dict) and o.get("amount")
    ]
    if not candidates:
        return None
    designed = [
        o for o in candidates if o.get("evidenceId") in DESIGNED_EVIDENCE_IDS
    ]
    return (designed or candidates)[0]


def _build_product(
    product: dict[str, Any],
    *,
    index: int,
    sauces: list[Any],
) -> ProductSeed | None:
    product_id = str(product["productId"])
    variants = _build_variants(product, product_id=product_id, sauces=sauces)
    if not variants:
        return None
    return ProductSeed(
        record={
            "releaseId": DEMO_RELEASE_ID,
            "productId": product_id,
            "name": str(product["name"]),
            "description": product.get("descriptionSummary") or "",
            "mediaRefs": [],
            "categoryIds": [str(product["categoryId"])],
            "displayOrder": index,
            "status": "active",
            "variants": [variant for variant, _ in variants],
            "updatedAt": SEED_TIMESTAMP,
        },
        prices={variant["variantId"]: price for variant, price in variants},
    )


def _build_variants(
    product: dict[str, Any],
    *,
    product_id: str,
    sauces: list[Any],
) -> list[tuple[dict[str, Any], Decimal]]:
    raw_variants = product.get("variants")
    product_price = _selected_price(product.get("priceObservations"))
    if not isinstance(raw_variants, list) or not raw_variants:
        if product_price is None:
            return []
        name = _default_variant_name(str(product.get("categoryId", "")))
        return [
            (
                _variant_record(
                    variant_id=_variant_slug(product_id, name),
                    name=name,
                    modifier_groups=_build_modifier_groups(product, sauces),
                ),
                product_price,
            )
        ]

    variants: list[tuple[dict[str, Any], Decimal]] = []
    used_ids: set[str] = set()
    for index, raw_variant in enumerate(raw_variants):
        if not isinstance(raw_variant, dict):
            continue
        price = _selected_price(raw_variant.get("priceObservations"))
        if price is None and len(raw_variants) == 1:
            price = product_price
        if price is None:
            continue
        name = str(raw_variant.get("name") or f"Variant {index + 1}")
        variant_id = _unique_slug(_variant_slug(product_id, name), used_ids)
        variants.append(
            (
                _variant_record(
                    variant_id=variant_id,
                    name=name,
                    modifier_groups=_build_modifier_groups(product, sauces),
                ),
                price,
            )
        )
    return variants


def _variant_record(
    *,
    variant_id: str,
    name: str,
    modifier_groups: list[dict[str, Any]],
) -> dict[str, Any]:
    return {
        "variantId": variant_id,
        "name": name,
        "sku": variant_id,
        "status": "active",
        "allergens": [],
        "modifierGroups": modifier_groups,
        "recommendations": [],
    }


def _build_modifier_groups(
    product: dict[str, Any],
    raw_sauces: list[Any],
) -> list[dict[str, Any]]:
    raw_groups = product.get("modifierGroups")
    if not isinstance(raw_groups, list):
        return []

    groups: list[dict[str, Any]] = []
    used_group_ids: set[str] = set()
    used_option_ids: set[str] = set()
    for index, raw_group in enumerate(raw_groups):
        if not isinstance(raw_group, dict):
            continue
        title = str(raw_group.get("name") or f"Group {index + 1}")
        raw_options = raw_group.get("options")
        if not isinstance(raw_options, list) or not raw_options:
            # The draft documents sauce groups without listing their options;
            # the client boards list the signature sauces separately.
            raw_options = raw_sauces if "sauce" in title.casefold() else []
        if not raw_options:
            continue

        selection_text = str(raw_group.get("selectionText") or "")
        min_select = _selection_min(raw_group, title, selection_text)
        max_select = _selection_max(raw_group, title, min_select, len(raw_options))
        group_id = _unique_slug(_slugify(title), used_group_ids)
        options = [
            _option_record(option, option_index, used_option_ids)
            for option_index, option in enumerate(raw_options)
            if isinstance(option, dict)
        ]
        if not options:
            continue
        groups.append(
            {
                "groupId": group_id,
                "slotKey": group_id,
                "title": title,
                "presentationHint": "cards" if max_select > 1 else "radio",
                "minSelect": min_select,
                "maxSelect": max_select,
                "displayOrder": index,
                "options": options,
            }
        )
    return groups


def _option_record(
    option: dict[str, Any],
    index: int,
    used_option_ids: set[str],
) -> dict[str, Any]:
    name = str(option.get("name") or f"Option {index + 1}")
    record: dict[str, Any] = {
        "optionId": _unique_slug(_slugify(name), used_option_ids),
        "name": name,
        "displayOrder": index,
        "defaultSelected": False,
        "minQuantity": 1,
        "maxQuantity": 1,
    }
    adjustment = _selected_price(option.get("priceAdjustmentObservations"))
    if adjustment is not None and adjustment != 0:
        record["priceAdjustment"] = {
            "amount": adjustment,
            "currency": CURRENCY,
            "type": "per_unit",
        }
    return record


def _selection_min(raw_group: dict[str, Any], title: str, selection_text: str) -> int:
    if isinstance(raw_group.get("minSelect"), int):
        return max(0, int(raw_group["minSelect"]))
    if "sauce" in title.casefold() or "protein" in title.casefold():
        return 1
    if "choice of" in selection_text.casefold():
        return 1
    return 0


def _selection_max(
    raw_group: dict[str, Any],
    title: str,
    min_select: int,
    option_count: int,
) -> int:
    if isinstance(raw_group.get("maxSelect"), int):
        return max(0, int(raw_group["maxSelect"]))
    if "sauce" in title.casefold() or "protein" in title.casefold():
        return max(1, min_select)
    return max(min_select, option_count)


def _selected_price(observations: object) -> Decimal | None:
    selected = select_observation(observations)
    if selected is None:
        return None
    return Decimal(str(selected["amount"])).quantize(Decimal("0.01"))


def _build_restaurant(store: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": store["id"],
        "name": store["name"],
        "status": store["status"],
        "addressLine": store["addressLine"],
        "city": store["city"],
        "state": store["state"],
        "postalCode": store["postalCode"],
        "country": store["country"],
        "timezone": "America/New_York",
        "latitude": store["latitude"],
        "longitude": store["longitude"],
        "hours": [{"label": "orderAheadHours", "display": store["orderAheadHours"]}],
        "serviceModes": list(store["serviceModes"]),
        "externalRefs": {},
        "createdAt": SEED_TIMESTAMP,
        "updatedAt": SEED_TIMESTAMP,
    }


def _require_unique_variant_ids(products: list[ProductSeed]) -> None:
    seen: dict[str, str] = {}
    for product in products:
        for variant_id in product.prices:
            owner = seen.setdefault(variant_id, product.record["productId"])
            if owner != product.record["productId"]:
                raise ValueError(
                    f"Variant ID {variant_id!r} is used by {owner} and "
                    f"{product.record['productId']}; menu entries require "
                    "release-unique variant IDs"
                )


def _default_variant_name(category_id: str) -> str:
    return "Meal" if category_id == "kids-meals" else "Regular"


def _variant_slug(product_id: str, variant_name: str) -> str:
    return f"{_slugify(product_id)}-{_slugify(variant_name)}"


def _slugify(value: str) -> str:
    ascii_value = (
        unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")
    )
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", ascii_value).strip("-").lower()
    return slug or "item"


def _unique_slug(slug: str, used: set[str]) -> str:
    candidate = slug
    index = 2
    while candidate in used:
        candidate = f"{slug}-{index}"
        index += 1
    used.add(candidate)
    return candidate


# ---------------------------------------------------------------------------
# Seed records -> D1 SQL
# ---------------------------------------------------------------------------


def _json(value: Any) -> str:
    """Serialize nested data; Decimals become exact decimal strings."""

    def default(item: Any) -> str:
        if isinstance(item, Decimal):
            return format(item.quantize(Decimal("0.01")), "f")
        raise TypeError(f"Cannot serialize {type(item).__name__}")

    return json.dumps(value, default=default, ensure_ascii=False, separators=(",", ":"))


def build_statements(payload: SeedPayload) -> list[Statement]:
    """Idempotent, foreign-key-ordered statements for the seed."""

    store_ids = [store["id"] for store in DEMO_STORES]
    store_placeholders = ", ".join("?" for _ in store_ids)
    release = payload.release
    statements: list[Statement] = [
        Statement(
            "INSERT INTO catalog_releases "
            "(id, scope_id, version, status, categories_json, created_at, published_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?) "
            "ON CONFLICT (id) DO UPDATE SET scope_id = excluded.scope_id, "
            "version = excluded.version, status = excluded.status, "
            "categories_json = excluded.categories_json, "
            "published_at = excluded.published_at",
            (
                release["id"],
                release["scopeId"],
                release["version"],
                release["status"],
                _json(release["categories"]),
                release["createdAt"],
                release["publishedAt"],
            ),
        ),
        Statement(
            "DELETE FROM restaurant_menu_entries WHERE release_id = ? "
            f"AND restaurant_id IN ({store_placeholders})",
            (DEMO_RELEASE_ID, *store_ids),
        ),
        Statement(
            "DELETE FROM catalog_products WHERE release_id = ?",
            (DEMO_RELEASE_ID,),
        ),
    ]
    statements += [
        Statement(
            "INSERT INTO catalog_products "
            "(release_id, product_id, name, description, media_refs_json, "
            "category_ids_json, display_order, status, variants_json, updated_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                product["releaseId"],
                product["productId"],
                product["name"],
                product["description"],
                _json(product["mediaRefs"]),
                _json(product["categoryIds"]),
                product["displayOrder"],
                product["status"],
                _json(product["variants"]),
                product["updatedAt"],
            ),
        )
        for product in payload.products
    ]
    statements += [
        Statement(
            "INSERT INTO restaurants "
            "(id, name, status, address_line, city, state, postal_code, country, "
            "timezone, latitude, longitude, hours_json, service_modes_json, "
            "external_refs_json, created_at, updated_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) "
            "ON CONFLICT (id) DO UPDATE SET name = excluded.name, "
            "status = excluded.status, address_line = excluded.address_line, "
            "city = excluded.city, state = excluded.state, "
            "postal_code = excluded.postal_code, country = excluded.country, "
            "timezone = excluded.timezone, latitude = excluded.latitude, "
            "longitude = excluded.longitude, hours_json = excluded.hours_json, "
            "service_modes_json = excluded.service_modes_json, "
            "external_refs_json = excluded.external_refs_json, "
            "updated_at = excluded.updated_at",
            (
                r["id"],
                r["name"],
                r["status"],
                r["addressLine"],
                r["city"],
                r["state"],
                r["postalCode"],
                r["country"],
                r["timezone"],
                r["latitude"],
                r["longitude"],
                _json(r["hours"]),
                _json(r["serviceModes"]),
                _json(r["externalRefs"]),
                r["createdAt"],
                r["updatedAt"],
            ),
        )
        for r in payload.restaurants
    ]
    statements += [
        Statement(
            "INSERT INTO restaurant_catalogs (restaurant_id, active_release_id, updated_at) "
            "VALUES (?, ?, ?) ON CONFLICT (restaurant_id) DO UPDATE SET "
            "active_release_id = excluded.active_release_id, "
            "updated_at = excluded.updated_at",
            (c["restaurantId"], c["activeReleaseId"], c["updatedAt"]),
        )
        for c in payload.catalogs
    ]
    statements += [
        Statement(
            "INSERT INTO restaurant_menu_entries "
            "(restaurant_id, release_id, product_id, variant_id, price_amount, "
            "currency, availability_json, fulfillment_modes_json, effective_from, "
            "effective_to, updated_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?)",
            (
                e["restaurantId"],
                e["releaseId"],
                e["productId"],
                e["variantId"],
                format(e["price"]["amount"], "f"),
                e["price"]["currency"],
                _json(e["availability"]),
                _json(e["fulfillmentModes"]),
                e["updatedAt"],
            ),
        )
        for e in payload.entries
    ]
    return statements


def _literal(value: SqlValue) -> str:
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "1" if value else "0"
    if isinstance(value, (int, float)):
        return repr(value)
    return "'" + str(value).replace("'", "''") + "'"


def render_sql(statements: list[Statement]) -> str:
    """Render statements with inlined literals for `wrangler d1 execute --file`."""

    lines = [
        "-- Phase 1 DEMO seed generated by scripts/d1/seed_phase1.py.",
        "-- Not a client-approved catalog. Apply migrations first.",
    ]
    for statement in statements:
        parts = statement.sql.split("?")
        if len(parts) - 1 != len(statement.params):
            raise ValueError("Placeholder count does not match parameters")
        rendered = parts[0] + "".join(
            _literal(value) + part
            for value, part in zip(statement.params, parts[1:])
        )
        lines.append(rendered + ";")
    return "\n".join(lines) + "\n"


async def seed_database(database: D1Database, payload: SeedPayload) -> list[str]:
    """Apply pending migrations and write the seed; returns migrations applied."""

    applied = await apply_migrations(database)
    await database.run_batch(build_statements(payload))
    return applied


def default_draft_path() -> Path:
    """The repo draft when running from a checkout, else the Compose mount."""

    for candidate in (DEFAULT_DRAFT, CONTAINER_DRAFT):
        if candidate.is_file():
            return candidate
    return DEFAULT_DRAFT


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Seed the Phase 1 demo restaurants, catalog, and menus into D1.",
    )
    parser.add_argument(
        "--file",
        type=Path,
        default=None,
        help=(
            "Draft catalog JSON (default: the research draft in docs/, or "
            "/seed/client-menu-seed-draft.json inside the Compose container)."
        ),
    )
    output = parser.add_mutually_exclusive_group()
    output.add_argument(
        "--dry-run",
        action="store_true",
        help="Build and report the seed without writing anything.",
    )
    output.add_argument(
        "--emit-sql",
        type=Path,
        metavar="PATH",
        help="Write the seed as SQL for `wrangler d1 execute --file` instead.",
    )
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")

    draft_path = args.file or default_draft_path()
    if not draft_path.is_file():
        parser.error(
            f"seed draft not found: {draft_path}. Pass --file PATH "
            "(in Compose the draft is mounted at /seed/client-menu-seed-draft.json)."
        )
    payload = build_seed(load_draft(draft_path))
    logger.info(
        "Prepared %d restaurants, %d products, %d menu entries for release %s",
        len(payload.restaurants),
        len(payload.products),
        len(payload.entries),
        DEMO_RELEASE_ID,
    )
    if payload.skipped:
        logger.warning("Skipped draft items: %s", "; ".join(payload.skipped))

    if args.dry_run:
        logger.info("Dry run complete; no writes performed")
        return

    if args.emit_sql:
        args.emit_sql.parent.mkdir(parents=True, exist_ok=True)
        args.emit_sql.write_text(
            render_sql(build_statements(payload)), encoding="utf-8"
        )
        logger.info("Wrote %s", args.emit_sql)
        return

    async def run() -> None:
        database = D1Database.from_settings(Settings())
        await database.connect()
        try:
            applied = await seed_database(database, payload)
            if applied:
                logger.info("Applied migrations: %s", ", ".join(applied))
            logger.info("Phase 1 demo seed written (%s D1)", database.mode)
        finally:
            await database.close()

    asyncio.run(run())


if __name__ == "__main__":
    main()
