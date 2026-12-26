"""Product options (modifier groups) as the CMS editor reads and writes them.

The menu stores a copy of each group inside every variant that asks it
(`variants_json[].modifierGroups`). The editor shows one entry per distinct
group with the variants it applies to, and a save writes the copies back.
Pure functions: no database access.
"""

from __future__ import annotations

from dataclasses import dataclass, replace
from decimal import Decimal, InvalidOperation
import json
from typing import Any

from app.features.catalog_import.rules import (
    MAX_PRICE,
    group_document,
    group_id as make_group_id,
    option_document,
    option_id as make_option_id,
    selection_bounds_error,
)
from app.features.shared_choices.lists import Lists, group_options

MAX_GROUPS_PER_VARIANT = 20
MAX_OPTIONS_PER_GROUP = 50
# Selections name a group and option in at most 120 characters each
# (`SelectionInput`); new IDs stay well below that, leaving room for a suffix.
_MAX_NEW_GROUP_ID = 60
_MAX_NEW_OPTION_ID = 110


class OptionsError(ValueError):
    """A save that breaks an options rule; the message is shown to the admin."""


@dataclass(frozen=True)
class OptionEdit:
    option_id: str | None
    name: str
    price_adjustment: Decimal | None
    default_selected: bool


@dataclass(frozen=True)
class GroupEdit:
    group_id: str | None
    title: str
    min_select: int
    max_select: int
    variant_ids: list[str]
    options: list[OptionEdit]
    # A shared list whose choices are used instead of `options`.
    list_id: str | None = None


# --- Reading -------------------------------------------------------------------


def read_groups(variants: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """One entry per distinct group, listing the variants that ask it.

    Identical copies on several variants merge into one entry. Copies that share
    an ID but differ (possible from a variant-specific CSV) stay separate.
    """

    entries: list[dict[str, Any]] = []
    by_key: dict[str, dict[str, Any]] = {}
    for variant in variants:
        for group in _ordered(variant.get("modifierGroups", [])):
            entry = _entry(group)
            key = json.dumps(entry, sort_keys=True)
            if key in by_key:
                by_key[key]["variantIds"].append(variant["variantId"])
                continue
            entry["variantIds"] = [variant["variantId"]]
            by_key[key] = entry
            entries.append(entry)
    return entries


def _entry(group: dict[str, Any]) -> dict[str, Any]:
    return {
        "groupId": group["groupId"],
        "title": group.get("title", ""),
        "minSelect": int(group.get("minSelect", 0)),
        "maxSelect": int(group.get("maxSelect", 1)),
        "listId": group.get("listId"),
        "options": [
            {
                "optionId": option["optionId"],
                "name": option.get("name", ""),
                "priceAdjustment": _amount_text(option.get("priceAdjustment")),
                "defaultSelected": bool(option.get("defaultSelected", False)),
            }
            for option in _ordered(group.get("options", []))
        ],
    }


def _ordered(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    # Stable: groups imported from CSV all have displayOrder 0.
    return sorted(items, key=lambda item: item.get("displayOrder", 0))


def _amount_text(adjustment: Any) -> str | None:
    if not isinstance(adjustment, dict) or adjustment.get("amount") in (None, ""):
        return None
    try:
        amount = Decimal(str(adjustment["amount"]))
    except InvalidOperation:
        return None
    return f"{amount:.2f}" if amount else None


# --- Writing -------------------------------------------------------------------


def apply_groups(
    variants: list[dict[str, Any]], edits: list[GroupEdit], lists: Lists
) -> list[dict[str, Any]]:
    """The product's variants with their groups replaced by `edits`.

    The order of `edits` is the display order. Existing group and option IDs
    are kept, so a renamed choice still matches a saved bag line. Fields the
    editor does not show are kept from the stored group or option.
    """

    variant_ids = [variant["variantId"] for variant in variants]
    stored_groups = _stored_groups(variants)
    stored_options = {
        group_id: {o["optionId"]: o for g in copies for o in g.get("options", [])}
        for group_id, copies in stored_groups.items()
    }
    taken_group_ids = set(stored_groups)
    asked: dict[str, list[dict[str, Any]]] = {variant_id: [] for variant_id in variant_ids}

    for position, edit in enumerate(edits):
        label = f"{edit.title!r}"
        shared = None
        if edit.list_id is not None:
            shared = lists.get(edit.list_id)
            if shared is None:
                raise OptionsError(f"{label} uses a shared list that no longer exists.")
            edit = replace(
                edit,
                options=[OptionEdit(None, o.name, o.price, False) for o in shared.options],
            )
        _check_group(edit, label, variant_ids)

        if edit.group_id is None:
            group_id = unique_id(cut_id(make_group_id(edit.title), _MAX_NEW_GROUP_ID), taken_group_ids)
            taken_group_ids.add(group_id)
            base = None
            known_options: dict[str, dict[str, Any]] = {}
        else:
            if edit.group_id not in stored_groups:
                raise OptionsError(f"{label} refers to a group this product does not have.")
            group_id = edit.group_id
            base = next(
                (
                    copy
                    for copy in stored_groups[group_id]
                    if copy.get("_variantId") in edit.variant_ids
                ),
                stored_groups[group_id][0],
            )
            known_options = stored_options[group_id]

        taken_option_ids = set(known_options)
        options: list[dict[str, Any]] = []
        used: set[str] = set()
        for index, choice in enumerate([] if shared else edit.options):
            if choice.option_id is None:
                option_id = unique_id(
                    cut_id(make_option_id(group_id, choice.name), _MAX_NEW_OPTION_ID),
                    taken_option_ids,
                )
                taken_option_ids.add(option_id)
                option_base = None
            else:
                if choice.option_id not in known_options:
                    raise OptionsError(
                        f"{label}: {choice.name!r} refers to a choice this group does not have."
                    )
                option_id = choice.option_id
                option_base = known_options[option_id]
            if option_id in used:
                raise OptionsError(f"{label}: {choice.name!r} is listed twice.")
            used.add(option_id)
            options.append(
                option_document(
                    option_id,
                    choice.name,
                    index,
                    choice.default_selected,
                    choice.price_adjustment,
                    base=option_base,
                )
            )

        document = group_document(
            group_id,
            edit.title,
            edit.min_select,
            edit.max_select,
            position,
            options,
            base=_without_marker(base),
        )
        document.pop("listId", None)
        if shared:
            document["listId"] = shared.id
            document["options"] = group_options(shared, group_id, list(known_options.values()))
        for variant_id in dict.fromkeys(edit.variant_ids):
            asked[variant_id].append(document)

    names = {variant["variantId"]: variant.get("name", "") for variant in variants}
    for variant_id, groups in asked.items():
        _check_variant(names[variant_id], groups)

    # Each variant gets its own copy, so the stored JSON has no shared objects.
    return [
        {**variant, "modifierGroups": json.loads(json.dumps(asked[variant["variantId"]]))}
        for variant in variants
    ]


def changes_summary(
    before: list[dict[str, Any]], after: list[dict[str, Any]]
) -> dict[str, list[str]]:
    """Group titles added, removed, and changed: the audit row's summary."""

    old, new = _by_group_id(before), _by_group_id(after)
    return {
        "added": [_title(new[g]) for g in new if g not in old],
        "removed": [_title(old[g]) for g in old if g not in new],
        "changed": [_title(new[g]) for g in new if g in old and old[g] != new[g]],
    }


def _by_group_id(variants: list[dict[str, Any]]) -> dict[str, list[dict[str, Any]]]:
    groups: dict[str, list[dict[str, Any]]] = {}
    for entry in read_groups(variants):
        groups.setdefault(entry["groupId"], []).append(entry)
    return groups


def _title(entries: list[dict[str, Any]]) -> str:
    return entries[0]["title"]


def _stored_groups(variants: list[dict[str, Any]]) -> dict[str, list[dict[str, Any]]]:
    groups: dict[str, list[dict[str, Any]]] = {}
    for variant in variants:
        for group in variant.get("modifierGroups", []):
            groups.setdefault(group["groupId"], []).append(
                {**group, "_variantId": variant["variantId"]}
            )
    return groups


def _without_marker(group: dict[str, Any] | None) -> dict[str, Any] | None:
    if group is None:
        return None
    return {key: value for key, value in group.items() if key != "_variantId"}


def _check_group(edit: GroupEdit, label: str, variant_ids: list[str]) -> None:
    bounds_error = selection_bounds_error(edit.min_select, edit.max_select)
    if bounds_error:
        raise OptionsError(f"{label}: {bounds_error}")
    if not edit.options:
        raise OptionsError(f"{label} needs at least one choice.")
    if len(edit.options) > MAX_OPTIONS_PER_GROUP:
        raise OptionsError(f"{label} can have at most {MAX_OPTIONS_PER_GROUP} choices.")
    if len(edit.options) < edit.min_select:
        raise OptionsError(
            f"{label} asks for at least {edit.min_select} choices "
            f"but has only {len(edit.options)}."
        )
    if sum(choice.default_selected for choice in edit.options) > edit.max_select:
        raise OptionsError(f"{label} has more preselected choices than max allows.")
    names = [choice.name.casefold() for choice in edit.options]
    duplicate = next((name for name in names if names.count(name) > 1), None)
    if duplicate is not None:
        raise OptionsError(f"{label}: two choices are called {duplicate!r}.")
    for choice in edit.options:
        amount = choice.price_adjustment
        if amount is not None and not (Decimal("0.01") <= amount <= MAX_PRICE):
            raise OptionsError(
                f"{label}: the extra price of {choice.name!r} must be from 0.01 to "
                f"{MAX_PRICE:.2f}, or empty for none."
            )
    if not edit.variant_ids:
        raise OptionsError(f"{label} must apply to at least one variant.")
    unknown = [v for v in edit.variant_ids if v not in variant_ids]
    if unknown:
        raise OptionsError(f"{label} names unknown variants: {', '.join(unknown)}.")


def _check_variant(name: str, groups: list[dict[str, Any]]) -> None:
    if len(groups) > MAX_GROUPS_PER_VARIANT:
        raise OptionsError(
            f"{name!r} can have at most {MAX_GROUPS_PER_VARIANT} option groups."
        )
    ids = [group["groupId"] for group in groups]
    titles = [group["title"].casefold() for group in groups]
    for index, group in enumerate(groups):
        if ids.count(group["groupId"]) > 1 or titles.count(titles[index]) > 1:
            raise OptionsError(f"{name!r} has two groups called {group['title']!r}.")


def cut_id(value: str, length: int) -> str:
    return value[:length].rstrip("-") or value[:length]


def unique_id(candidate: str, taken: set[str]) -> str:
    if candidate not in taken:
        return candidate
    number = 2
    while f"{candidate}-{number}" in taken:
        number += 1
    return f"{candidate}-{number}"
