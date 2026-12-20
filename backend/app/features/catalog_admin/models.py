"""Records the single-item CMS editor reads and writes."""

from __future__ import annotations

from dataclasses import dataclass, field
from decimal import Decimal
from typing import Any, Literal

ProductStatus = Literal["active", "hidden"]
RestaurantStatus = Literal["open", "closed"]


@dataclass(frozen=True)
class Release:
    """The published catalog release that the editor changes in place."""

    id: str
    categories: list[dict[str, Any]]
    # Exact stored text, used to detect a concurrent category change.
    categories_json: str


@dataclass(frozen=True)
class Product:
    product_id: str
    name: str
    description: str
    category_id: str
    display_order: int
    status: str
    # Stored `variants_json` documents, modifier groups included.
    variants: list[dict[str, Any]]
    updated_at: str


@dataclass(frozen=True)
class Restaurant:
    id: str
    name: str
    status: str
    address_line: str
    city: str
    state: str
    postal_code: str
    country: str
    timezone: str
    latitude: float | None
    longitude: float | None
    hours_text: str
    service_modes: list[str]
    updated_at: str
    # The release this restaurant's menu comes from; None without a menu.
    active_release_id: str | None = None


@dataclass(frozen=True)
class Price:
    product_id: str
    variant_id: str
    amount: Decimal
    available: bool


@dataclass(frozen=True)
class PriceChange:
    """A price to write for every restaurant in `restaurant_ids`."""

    product_id: str
    variant_id: str
    amount: Decimal
    available: bool


@dataclass(frozen=True)
class RestaurantFields:
    """Everything an admin can set on a restaurant."""

    name: str
    status: str
    address_line: str
    city: str
    state: str
    postal_code: str
    country: str
    timezone: str
    latitude: float | None
    longitude: float | None
    hours_text: str
    service_modes: list[str] = field(default_factory=list)


@dataclass(frozen=True)
class PriceSheet:
    """One restaurant's prices for every variant on the current menu."""

    restaurant: Restaurant
    release: Release
    products: list[Product]
    prices: list[Price]
