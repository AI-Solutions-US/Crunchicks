"""Catalog rules shared by the CSV import and the single-item CMS editor."""

from __future__ import annotations

from decimal import Decimal
import json
import re
from typing import Any

from app.core.text import slugify

CURRENCY = "USD"
MAX_PRICE = Decimal("10000")
DEFAULT_VARIANT = "Regular"
DEFAULT_TIMEZONE = "America/New_York"
# Every catalog is one published release in this scope.
SCOPE_ID = "global"

ID_PATTERN = re.compile(r"^[a-z0-9][a-z0-9_-]{0,79}$")

RESTAURANT_STATUSES = ("open", "closed")
SERVICE_MODES = ("pickup", "delivery")

MAX_NAME = 120
MAX_VARIANT_NAME = 80
MAX_CATEGORY_NAME = 80
MAX_DESCRIPTION = 1000


def make_id(value: str) -> str:
    """A catalog ID from a name; empty when the name has no letters or digits."""

    candidate = slugify(value)[:80].strip("-")
    return candidate if ID_PATTERN.match(candidate) else ""


def variant_id(product_id: str, variant_name: str) -> str:
    """Variant IDs carry their product ID, so they are unique in a release."""

    return f"{product_id}-{slugify(variant_name) or 'variant'}"


def variant_document(variant_id_: str, name: str, groups: list[dict[str, Any]]) -> dict[str, Any]:
    """The `variants_json` entry for one variant, as the menu reads it."""

    return {
        "variantId": variant_id_,
        "name": name,
        "sku": variant_id_,
        "status": "active",
        "allergens": [],
        "modifierGroups": groups,
        "recommendations": [],
    }


def hours_document(text: str) -> list[dict[str, str]]:
    """`restaurants.hours_json` for the free-text opening hours."""

    return [{"label": "orderAheadHours", "display": text}] if text else []


def hours_text(hours_json: str | None) -> str:
    """The free text stored by `hours_document`."""

    for entry in json.loads(hours_json or "[]"):
        if isinstance(entry, dict) and isinstance(entry.get("display"), str):
            return entry["display"]
    return ""


# --- Product options (modifier groups) ----------------------------------------

MAX_GROUP_TITLE = 80
MAX_OPTION_NAME = 80


def group_id(title: str) -> str:
    """A group ID from its title, as the CSV import makes it."""

    return slugify(title) or "group"


def option_id(group_id_: str, name: str) -> str:
    """Option IDs carry their group ID, so they are unique across a product."""

    return f"{group_id_}-{slugify(name) or 'option'}"


def selection_bounds_error(minimum: int, maximum: int) -> str | None:
    """Why a group's min/max cannot work, or None when they can."""

    if maximum < 1 or minimum < 0 or minimum > maximum:
        return "max must be at least 1 and not less than min."
    return None


def group_document(
    group_id_: str,
    title: str,
    minimum: int,
    maximum: int,
    display_order: int,
    options: list[dict[str, Any]],
    *,
    base: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """A `modifierGroups` entry, as the menu reads it.

    `base` is the stored group being edited; fields this function does not set
    are kept from it.
    """

    return {
        **(base or {}),
        "groupId": group_id_,
        "slotKey": (base or {}).get("slotKey") or group_id_,
        "title": title,
        "presentationHint": "cards" if maximum > 1 else "radio",
        "minSelect": minimum,
        "maxSelect": maximum,
        "displayOrder": display_order,
        "options": options,
    }


def option_document(
    option_id_: str,
    name: str,
    display_order: int,
    default_selected: bool,
    price_adjustment: Decimal | None,
    *,
    base: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """One option of a group. A missing or zero `price_adjustment` means no extra price."""

    option: dict[str, Any] = {
        "minQuantity": 1,
        "maxQuantity": 1,
        **(base or {}),
        "optionId": option_id_,
        "name": name,
        "displayOrder": display_order,
        "defaultSelected": default_selected,
    }
    option.pop("priceAdjustment", None)
    if price_adjustment:
        option["priceAdjustment"] = {
            "amount": f"{price_adjustment:.2f}",
            "currency": CURRENCY,
            "type": "per_unit",
        }
    return option
