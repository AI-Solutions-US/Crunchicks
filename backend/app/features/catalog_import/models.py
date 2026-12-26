from __future__ import annotations

from dataclasses import dataclass, field
from decimal import Decimal
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from app.features.shared_choices.lists import ChoiceList


@dataclass(frozen=True)
class ImportFiles:
    restaurants: str | None = None
    menu: str | None = None
    modifiers: str | None = None


@dataclass(frozen=True)
class Issue:
    """A problem in an uploaded file. `row` is the line number in a spreadsheet."""

    file: str
    message: str
    row: int | None = None
    column: str | None = None


@dataclass
class Issues:
    errors: list[Issue] = field(default_factory=list)
    warnings: list[Issue] = field(default_factory=list)


@dataclass(frozen=True)
class ParsedRestaurant:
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
    hours: str
    service_modes: list[str]


@dataclass(frozen=True)
class Price:
    amount: Decimal
    available: bool


@dataclass
class ParsedVariant:
    id: str
    name: str
    # Keyed by restaurant ID; None is the price for every other restaurant.
    prices: dict[str | None, Price] = field(default_factory=dict)
    modifier_groups: list[dict[str, Any]] = field(default_factory=list)


@dataclass
class ParsedProduct:
    id: str
    name: str
    description: str
    category_id: str
    variants: dict[str, ParsedVariant] = field(default_factory=dict)


@dataclass
class ParsedMenu:
    categories: dict[str, str]  # ID -> name, in display order
    products: dict[str, ParsedProduct]  # in display order


@dataclass(frozen=True)
class MenuEntry:
    restaurant_id: str
    product_id: str
    variant_id: str
    price: Price


@dataclass(frozen=True)
class CurrentState:
    """What the import is compared with."""

    restaurants: dict[str, str]  # ID -> name
    service_modes: dict[str, list[str]]
    next_version: int
    # Variant ID -> modifier groups, and product ID -> its first variant's.
    variant_groups: dict[str, list[dict[str, Any]]]
    product_groups: dict[str, list[dict[str, Any]]]
    # Shared choice lists by ID.
    lists: dict[str, ChoiceList] = field(default_factory=dict)


@dataclass(frozen=True)
class ImportPlan:
    restaurants: list[ParsedRestaurant]
    remove_restaurant_ids: list[str]
    menu: ParsedMenu | None
    menu_restaurant_ids: list[str]
    entries: list[MenuEntry]
    service_modes: dict[str, list[str]]
    version: int


@dataclass(frozen=True)
class ImportSummary:
    restaurants_added: list[str] = field(default_factory=list)
    restaurants_updated: int = 0
    restaurants_removed: list[str] = field(default_factory=list)
    categories: int = 0
    products: int = 0
    variants: int = 0
    prices: int = 0
    modifier_options: int = 0


@dataclass(frozen=True)
class ImportReport:
    applied: bool
    issues: Issues
    summary: ImportSummary
    release_id: str | None = None
