"""The real menu files in `catalog/` import cleanly and can be ordered."""

from pathlib import Path

from app.features.catalog_import.parser import (
    parse_menu,
    parse_modifiers,
    parse_restaurants,
)
from app.features.catalog_import.models import Issues

CATALOG = Path(__file__).resolve().parents[1] / "catalog"


def _menu():
    issues = Issues()
    menu = parse_menu((CATALOG / "crunchicks-menu.csv").read_text(), set(), issues)
    parse_modifiers((CATALOG / "crunchicks-options.csv").read_text(), menu, issues)
    assert not issues.errors
    return menu


def test_every_combo_asks_for_a_side_and_a_drink():
    combos = [
        variant
        for product in _menu().products.values()
        for variant in product.variants.values()
        if "Combo" in variant.name
    ]
    assert len(combos) == 16
    for variant in combos:
        titles = {group["title"] for group in variant.modifier_groups}
        assert {"Choose a Small Side", "Choose a Drink"} <= titles, variant.id


def test_items_sold_alone_do_not_ask_for_a_side():
    for product in _menu().products.values():
        for variant in product.variants.values():
            if "Only" in variant.name:
                titles = {group["title"] for group in variant.modifier_groups}
                assert not titles & {"Choose a Small Side", "Choose a Drink"}


def test_restaurants_file_is_valid():
    issues = Issues()
    restaurants = parse_restaurants(
        (CATALOG / "crunchicks-restaurants.csv").read_text(), issues
    )
    assert not issues.errors
    assert [restaurant.id for restaurant in restaurants] == ["child-st", "dewey-ave"]
    assert all(restaurant.service_modes == ["pickup"] for restaurant in restaurants)
