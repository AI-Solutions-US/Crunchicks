"""Parse and validate the import CSV files. Pure functions: no database access.

Every problem is collected, so an uploader can fix a file in one pass.
"""

from __future__ import annotations

from collections.abc import Iterator
import csv
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
import io
import re
from typing import Any
from zoneinfo import available_timezones

from app.core.text import slugify
from app.features.catalog_import.rules import (
    DEFAULT_TIMEZONE,
    DEFAULT_VARIANT,
    ID_PATTERN,
    MAX_GROUP_TITLE,
    MAX_OPTION_NAME,
    MAX_PRICE,
    group_document,
    group_id as make_group_id,
    option_document,
    option_id as make_option_id,
    selection_bounds_error,
    variant_id as make_variant_id,
)
from app.features.shared_choices.lists import (
    ChoiceList,
    Lists,
    group_options,
    group_signature,
    list_signature,
)
from app.features.catalog_import.models import (
    Issue,
    Issues,
    ParsedMenu,
    ParsedProduct,
    ParsedRestaurant,
    ParsedVariant,
    Price,
)

MAX_ROWS = 5_000
_TRUE = {"yes", "y", "true", "1"}
_FALSE = {"no", "n", "false", "0"}

RESTAURANT_COLUMNS = {
    "required": ["name", "address", "city", "state", "postal_code"],
    "optional": [
        "id",
        "country",
        "latitude",
        "longitude",
        "hours",
        "status",
        "pickup",
        "delivery",
        "timezone",
    ],
}
MENU_COLUMNS = {
    "required": ["category", "product", "price"],
    "optional": ["product_id", "description", "variant", "restaurants", "available"],
}
MODIFIER_COLUMNS = {
    "required": ["product_id", "group", "min", "max", "option"],
    "optional": ["variant", "price_adjustment", "default", "list"],
}


@dataclass(frozen=True)
class _Row:
    file: str
    number: int
    values: dict[str, str]
    issues: Issues

    def text(self, column: str, *, max_length: int = 200, default: str = "") -> str:
        value = self.values.get(column, "")
        if len(value) > max_length:
            self.error(column, f"Use at most {max_length} characters.")
        return value or default

    def required(self, column: str, *, max_length: int = 200) -> str:
        value = self.text(column, max_length=max_length)
        if not value:
            self.error(column, "A value is required.")
        return value

    def identifier(self, column: str, fallback: str) -> str:
        """An explicit ID, or one derived from `fallback`."""

        explicit = self.values.get(column, "")
        value = explicit or slugify(fallback)[:80].strip("-")
        if not ID_PATTERN.match(value):
            if explicit or fallback:
                self.error(
                    column,
                    f"{value!r} is not a valid ID. Use lowercase letters, "
                    "numbers, and hyphens.",
                )
            return ""
        return value

    def yes_no(self, column: str, *, default: bool) -> bool:
        value = self.values.get(column, "").lower()
        if not value:
            return default
        if value not in _TRUE | _FALSE:
            self.error(column, f"Use yes or no, not {value!r}.")
        return value in _TRUE

    def money(self, column: str, *, optional: bool = False) -> Decimal | None:
        raw = self.values.get(column, "")
        if not raw:
            if not optional:
                self.error(column, "A price is required.")
            return None
        cleaned = raw.replace("$", "").replace(" ", "")
        # "1,234.50" is fine; "5,99" is ambiguous and must not become 599.
        if re.fullmatch(r"\d{1,3}(,\d{3})+(\.\d+)?", cleaned):
            cleaned = cleaned.replace(",", "")
        try:
            amount = Decimal(cleaned) if re.fullmatch(r"\d+(\.\d+)?", cleaned) else None
        except InvalidOperation:
            amount = None
        if amount is None or amount > MAX_PRICE:
            self.error(column, f"{raw!r} is not a valid price. Use a format like 5.99.")
            return None
        if amount != amount.quantize(Decimal("0.01")):
            self.error(column, f"{raw!r} has more than two decimals.")
            return None
        return amount.quantize(Decimal("0.01"))

    def decimal(self, column: str, low: float, high: float) -> float | None:
        raw = self.values.get(column, "")
        if not raw:
            return None
        try:
            value = float(raw)
        except ValueError:
            value = float("nan")
        if not low <= value <= high:
            self.error(column, f"{raw!r} must be a number from {low:g} to {high:g}.")
            return None
        return value

    def whole_number(self, column: str) -> int:
        raw = self.values.get(column, "")
        if not re.fullmatch(r"\d{1,2}", raw):
            self.error(column, f"{raw!r} must be a whole number from 0 to 99.")
            return 0
        return int(raw)

    def error(self, column: str | None, message: str) -> None:
        self.issues.errors.append(Issue(self.file, message, self.number, column))


def _read(
    text: str, *, file: str, columns: dict[str, list[str]], issues: Issues
) -> Iterator[_Row]:
    text = text.lstrip("﻿")
    header_line = text.split("\n", 1)[0]
    # Excel writes semicolons in locales that use a decimal comma.
    delimiter = ";" if header_line.count(";") > header_line.count(",") else ","
    reader = csv.reader(io.StringIO(text, newline=""), delimiter=delimiter, strict=True)
    try:
        header = [re.sub(r"[\s-]+", "_", h.strip().lower()) for h in next(reader, [])]
        known = columns["required"] + columns["optional"]
        missing = [name for name in columns["required"] if name not in header]
        if missing:
            issues.errors.append(
                Issue(file, f"Missing columns: {', '.join(missing)}.", 1)
            )
            return
        duplicated = sorted({h for h in header if h and header.count(h) > 1})
        if duplicated:
            issues.errors.append(
                Issue(file, f"Repeated columns: {', '.join(duplicated)}.", 1)
            )
            return
        unknown = [name for name in header if name and name not in known]
        if unknown:
            issues.warnings.append(
                Issue(file, f"Ignored unknown columns: {', '.join(unknown)}.", 1)
            )

        count = 0
        for record in reader:
            cells = [cell.strip() for cell in record]
            if not any(cells):
                continue
            count += 1
            if count > MAX_ROWS:
                issues.errors.append(
                    Issue(file, f"The file has more than {MAX_ROWS:,} rows.")
                )
                return
            row = _Row(file, reader.line_num, dict(zip(header, cells)), issues)
            if len([c for c in cells[len(header) :] if c]):
                row.error(
                    None,
                    "The row has more values than there are columns. Put text that "
                    "contains commas in double quotes.",
                )
                continue
            yield row
        if count == 0:
            issues.errors.append(Issue(file, "The file has no rows."))
    except csv.Error as exc:
        issues.errors.append(
            Issue(file, f"The file is not valid CSV: {exc}.", reader.line_num)
        )


def parse_restaurants(text: str, issues: Issues) -> list[ParsedRestaurant]:
    restaurants: dict[str, ParsedRestaurant] = {}
    for row in _read(
        text, file="restaurants", columns=RESTAURANT_COLUMNS, issues=issues
    ):
        name = row.required("name", max_length=120)
        restaurant_id = row.identifier("id", name)
        status = row.text("status", default="open").lower()
        if status not in {"open", "closed"}:
            row.error("status", f"Use open or closed, not {status!r}.")
        latitude = row.decimal("latitude", -90, 90)
        longitude = row.decimal("longitude", -180, 180)
        if bool(row.values.get("latitude")) != bool(row.values.get("longitude")):
            row.error("latitude", "Give both latitude and longitude, or neither.")
        zone = row.text("timezone", max_length=60, default=DEFAULT_TIMEZONE)
        if zone not in available_timezones():
            row.error("timezone", f"Use a time zone such as {DEFAULT_TIMEZONE}.")
        modes = [
            mode for mode in ("pickup", "delivery") if row.yes_no(mode, default=True)
        ]
        restaurant = ParsedRestaurant(
            id=restaurant_id,
            name=name,
            status=status,
            address_line=row.required("address"),
            city=row.required("city", max_length=100),
            state=row.required("state", max_length=50),
            postal_code=row.required("postal_code", max_length=20),
            country=row.text("country", max_length=50, default="US"),
            timezone=zone,
            latitude=latitude,
            longitude=longitude,
            hours=row.text("hours", max_length=120),
            service_modes=modes,
        )
        if not restaurant_id:
            continue
        if restaurant_id in restaurants:
            row.error("id", f"The restaurant ID {restaurant_id!r} is used twice.")
            continue
        restaurants[restaurant_id] = restaurant
    return list(restaurants.values())


def parse_menu(text: str, known_restaurants: set[str], issues: Issues) -> ParsedMenu:
    menu = ParsedMenu(categories={}, products={})
    variant_owners: dict[str, str] = {}
    for row in _read(text, file="menu", columns=MENU_COLUMNS, issues=issues):
        category = row.required("category", max_length=80)
        name = row.required("product", max_length=120)
        product_id = row.identifier("product_id", name)
        description = row.text("description", max_length=1000)
        variant_name = row.text("variant", max_length=80, default=DEFAULT_VARIANT)
        amount = row.money("price")
        available = row.yes_no("available", default=True)
        category_id = slugify(category)
        if category and not category_id:
            row.error("category", "Use letters or numbers in the category name.")
        if not (product_id and category_id):
            continue
        menu.categories.setdefault(category_id, category)

        product = menu.products.get(product_id)
        if product is None:
            product = ParsedProduct(product_id, name, description, category_id)
            menu.products[product_id] = product
        else:
            if product.name != name:
                row.error(
                    "product",
                    f"{product_id!r} is already used by {product.name!r}. Give each "
                    "product its own product_id.",
                )
                continue
            if product.category_id != category_id:
                row.error(
                    "category",
                    f"{name!r} is already in "
                    f"{menu.categories[product.category_id]!r}.",
                )
                continue
            product.description = product.description or description

        variant_id = make_variant_id(product_id, variant_name)
        owner = variant_owners.setdefault(variant_id, product_id)
        if owner != product_id:
            row.error("variant", f"This option has the same ID as one of {owner!r}.")
            continue
        variant = product.variants.setdefault(
            variant_id, ParsedVariant(variant_id, variant_name)
        )

        listed = [
            item.strip()
            for item in re.split(r"[;|,]", row.text("restaurants", max_length=4000))
            if item.strip()
        ]
        unknown = [item for item in listed if item not in known_restaurants]
        if unknown:
            row.error("restaurants", f"Unknown restaurant IDs: {', '.join(unknown)}.")
        for restaurant_id in dict.fromkeys(listed) or [None]:
            if restaurant_id in variant.prices:
                where = f" for {restaurant_id!r}" if restaurant_id else ""
                row.error(
                    "price", f"{name} ({variant_name}) already has a price{where}."
                )
            elif amount is not None:
                variant.prices[restaurant_id] = Price(amount, available)
    return menu


def parse_modifiers(
    text: str, menu: ParsedMenu, issues: Issues, lists: Lists | None = None
) -> int:
    """Attach modifier groups to the menu's variants; returns the option count.

    A row with a `list` and no `option` takes all its choices from that shared
    list. A question whose choices are exactly those of a list is put on it too,
    so importing a file again keeps the lists in use.
    """

    by_name = {item.name.casefold(): item for item in (lists or {}).values()}

    groups: dict[tuple[str, str, str], dict[str, Any]] = {}
    count = 0
    for row in _read(text, file="modifiers", columns=MODIFIER_COLUMNS, issues=issues):
        product_id = row.required("product_id", max_length=80)
        variant_name = row.text("variant", max_length=80)
        title = row.required("group", max_length=MAX_GROUP_TITLE)
        list_name = row.text("list", max_length=MAX_OPTION_NAME)
        shared = by_name.get(list_name.casefold())
        if list_name:
            option_name = ""
            if shared is None:
                row.error("list", f"There is no shared list called {list_name!r}.")
            if any(row.values.get(name) for name in ("option", "price_adjustment", "default")):
                row.error("option", "Leave the choice, its price, and default empty with a list.")
        else:
            option_name = row.required("option", max_length=MAX_OPTION_NAME)
        minimum, maximum = row.whole_number("min"), row.whole_number("max")
        adjustment = row.money("price_adjustment", optional=True)
        selected = row.yes_no("default", default=False)
        if not (product_id and title and (option_name or shared)):
            continue

        product = menu.products.get(product_id)
        if product is None:
            row.error("product_id", f"{product_id!r} is not in the menu file.")
            continue
        variants = [
            variant
            for variant in product.variants.values()
            if not variant_name or variant.name == variant_name
        ]
        if not variants:
            row.error("variant", f"{product.name!r} has no option {variant_name!r}.")
            continue
        group_id = make_group_id(title)

        key = (product_id, variant_name, group_id)
        group = groups.get(key)
        if group is None:
            bounds_error = selection_bounds_error(minimum, maximum)
            if bounds_error:
                row.error("max", bounds_error)
            group = group_document(group_id, title, minimum, maximum, 0, [])
            groups[key] = group
            for variant in variants:
                if any(g["groupId"] == group_id for g in variant.modifier_groups):
                    row.error("group", f"{title!r} is already set for {variant.name!r}.")
                    continue
                variant.modifier_groups.append(group)
        elif (group["minSelect"], group["maxSelect"]) != (minimum, maximum):
            row.error("min", f"min and max must be the same on every {title!r} row.")

        if shared:
            if group["options"]:
                row.error("list", f"{title!r} already has choices.")
                continue
            group["listId"] = shared.id
            group["options"].extend(group_options(shared, group_id, []))
            count += len(group["options"])
            continue
        if group.get("listId"):
            row.error("option", f"{title!r} takes its choices from a shared list.")
            continue

        # Option IDs are unique across a product, so include the group.
        option_id = make_option_id(group_id, option_name)
        if any(option["optionId"] == option_id for option in group["options"]):
            row.error("option", f"{option_name!r} is listed twice in {title!r}.")
            continue
        group["options"].append(
            option_document(
                option_id, option_name, len(group["options"]), selected, adjustment
            )
        )
        count += 1

    _use_lists(list(groups.values()), list(by_name.values()), issues)
    for (product_id, _, _), group in groups.items():
        if len(group["options"]) < group["minSelect"]:
            issues.errors.append(
                Issue(
                    "modifiers",
                    f"{product_id}: {group['title']!r} needs {group['minSelect']} "
                    f"choices but has only {len(group['options'])} options.",
                )
            )
        if sum(o["defaultSelected"] for o in group["options"]) > group["maxSelect"]:
            issues.errors.append(
                Issue(
                    "modifiers",
                    f"{product_id}: {group['title']!r} has more defaults than max.",
                )
            )
    return count


def _use_lists(groups: list[dict[str, Any]], lists: list[ChoiceList], issues: Issues) -> None:
    by_signature = {list_signature(item): item for item in reversed(lists)}
    used: dict[str, int] = {}
    for group in groups:
        signature = group_signature(group)
        shared = by_signature.get(signature) if signature else None
        if shared and not group.get("listId"):
            group["listId"] = shared.id
            group["options"] = group_options(shared, group["groupId"], group["options"])
            used[shared.name] = used.get(shared.name, 0) + 1
    for name, count in used.items():
        questions = "1 question uses" if count == 1 else f"{count} questions use"
        issues.warnings.append(
            Issue("modifiers", f"{questions} the shared list {name!r}: the choices are the same.")
        )
