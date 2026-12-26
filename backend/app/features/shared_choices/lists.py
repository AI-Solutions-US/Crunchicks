"""Lists of choices that many questions share, and how a question reads one.

Pure functions, used wherever a stored menu is read: by customers, the CMS, and
the CSV import.
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
import json
from typing import Any

from app.features.catalog_import.rules import option_document


@dataclass(frozen=True)
class SharedOption:
    option_id: str
    name: str
    price: Decimal | None


@dataclass(frozen=True)
class ChoiceList:
    id: str
    name: str
    options: list[SharedOption]
    updated_at: str


Lists = Mapping[str, ChoiceList]
Signature = tuple[tuple[str, Decimal], ...]


def options_from_json(text: str) -> list[SharedOption]:
    return [
        SharedOption(
            item["optionId"], item["name"], Decimal(item["price"]) if item.get("price") else None
        )
        for item in json.loads(text)
    ]


def options_to_json(options: list[SharedOption]) -> str:
    return json.dumps(
        [
            {
                "optionId": option.option_id,
                "name": option.name,
                "price": f"{option.price:.2f}" if option.price else None,
            }
            for option in options
        ],
        ensure_ascii=False,
        separators=(",", ":"),
    )


def group_options(
    choices: ChoiceList, group_id: str, stored: list[dict[str, Any]]
) -> list[dict[str, Any]]:
    """The list's choices as options of one question.

    The IDs match those the import makes from the same names, so bags saved
    before a question used the list stay valid.
    """

    known = {option.get("optionId"): option for option in stored}
    documents = []
    for order, option in enumerate(choices.options):
        option_id = f"{group_id}-{option.option_id}"
        documents.append(
            option_document(
                option_id, option.name, order, False, option.price, base=known.get(option_id)
            )
        )
    return documents


def with_lists(variants: list[dict[str, Any]], lists: Lists) -> list[dict[str, Any]]:
    """Stored variants with the current choices of every shared list filled in."""

    return [
        {
            **variant,
            "modifierGroups": [
                {
                    **group,
                    "options": group_options(
                        lists[group["listId"]], group["groupId"], group.get("options", [])
                    ),
                }
                if group.get("listId") in lists
                else group
                for group in variant.get("modifierGroups", [])
            ],
        }
        for variant in variants
    ]


def list_signature(choices: ChoiceList) -> Signature:
    return tuple(
        (option.name.casefold(), option.price or Decimal(0)) for option in choices.options
    )


def group_signature(group: dict[str, Any]) -> Signature | None:
    """What a question offers, or None when a list could not stand in for it."""

    options = sorted(group.get("options", []), key=lambda option: option.get("displayOrder", 0))
    if not options or any(option.get("defaultSelected") for option in options):
        return None
    try:
        return tuple(
            (
                str(option.get("name", "")).casefold(),
                Decimal(str((option.get("priceAdjustment") or {}).get("amount") or 0)),
            )
            for option in options
        )
    except InvalidOperation:
        return None


def link_same(variants: list[dict[str, Any]], choices: ChoiceList) -> list[dict[str, Any]] | None:
    """The variants with every question that offers the same choices put on the
    list, or None when there is none."""

    wanted = list_signature(choices)
    found = False
    result = []
    for variant in variants:
        groups = []
        for group in variant.get("modifierGroups", []):
            if not group.get("listId") and group_signature(group) == wanted:
                found = True
                group = {
                    **group,
                    "listId": choices.id,
                    "options": group_options(choices, group["groupId"], group["options"]),
                }
            groups.append(group)
        result.append({**variant, "modifierGroups": groups})
    return result if found else None
