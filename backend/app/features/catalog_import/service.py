from __future__ import annotations

from app.core.errors import ApplicationError
from app.features.catalog_import.models import (
    CurrentState,
    ImportFiles,
    ImportPlan,
    ImportReport,
    ImportSummary,
    Issue,
    Issues,
    MenuEntry,
    ParsedMenu,
)
from app.features.catalog_import.parser import (
    parse_menu,
    parse_modifiers,
    parse_restaurants,
)
from app.features.catalog_import.ports import CatalogImportRepository

# Keeps one import inside D1's free daily write allowance (100,000 rows, and an
# indexed row counts twice).
MAX_ENTRIES = 40_000


class InvalidImportError(ApplicationError):
    status_code = 422
    code = "invalid_import"
    message = "Choose a restaurants or a menu file."


class CatalogImportService:
    """Replace restaurants and menus from CSV files, all or nothing."""

    def __init__(self, repository: CatalogImportRepository) -> None:
        self._repository = repository

    async def run(
        self,
        files: ImportFiles,
        *,
        remove_missing_restaurants: bool,
        dry_run: bool,
        actor_id: str,
    ) -> ImportReport:
        if files.modifiers and not files.menu:
            raise InvalidImportError("Upload the options file together with its menu.")
        if not files.restaurants and not files.menu:
            raise InvalidImportError
        if remove_missing_restaurants and not files.restaurants:
            raise InvalidImportError("Removing restaurants needs a restaurants file.")

        state = await self._repository.load_state()
        issues = Issues()
        plan, summary = _plan(files, remove_missing_restaurants, state, issues)
        if issues.errors or dry_run:
            return ImportReport(applied=False, issues=issues, summary=summary)
        release_id = await self._repository.apply(plan, summary, actor_id=actor_id)
        return ImportReport(
            applied=True, issues=issues, summary=summary, release_id=release_id
        )


def _plan(
    files: ImportFiles,
    remove_missing: bool,
    state: CurrentState,
    issues: Issues,
) -> tuple[ImportPlan, ImportSummary]:
    restaurants = (
        parse_restaurants(files.restaurants, issues) if files.restaurants else []
    )
    listed = {restaurant.id for restaurant in restaurants}
    removed = [i for i in state.restaurants if remove_missing and i not in listed]
    final_names = {
        **{i: name for i, name in state.restaurants.items() if i not in removed},
        **{restaurant.id: restaurant.name for restaurant in restaurants},
    }
    service_modes = {
        **state.service_modes,
        **{restaurant.id: restaurant.service_modes for restaurant in restaurants},
    }

    menu: ParsedMenu | None = None
    entries: list[MenuEntry] = []
    option_count = 0
    if files.menu:
        menu = parse_menu(files.menu, set(final_names), issues)
        if files.modifiers:
            option_count = parse_modifiers(files.modifiers, menu, issues, state.lists)
        else:
            option_count = _keep_current_modifiers(menu, state, issues)
        entries = _entries(menu, list(final_names))
        if not final_names:
            issues.errors.append(
                Issue("menu", "There are no restaurants. Upload a restaurants file too.")
            )
        if len(entries) > MAX_ENTRIES:
            issues.errors.append(
                Issue(
                    "menu",
                    f"This menu has {len(entries):,} restaurant prices; the limit "
                    f"is {MAX_ENTRIES:,}.",
                )
            )
        priced = {entry.restaurant_id for entry in entries}
        for restaurant_id, name in final_names.items():
            if restaurant_id not in priced and not issues.errors:
                issues.warnings.append(
                    Issue("menu", f"{name} will have nothing available to order.")
                )
    elif added := [r.name for r in restaurants if r.id not in state.restaurants]:
        issues.warnings.append(
            Issue(
                "restaurants",
                f"New restaurants have no menu until you import one: {', '.join(added)}.",
            )
        )

    summary = ImportSummary(
        restaurants_added=[r.name for r in restaurants if r.id not in state.restaurants],
        restaurants_updated=len(listed & set(state.restaurants)),
        restaurants_removed=[state.restaurants[i] for i in removed],
        categories=len(menu.categories) if menu else 0,
        products=len(menu.products) if menu else 0,
        variants=sum(len(p.variants) for p in menu.products.values()) if menu else 0,
        prices=len(entries),
        modifier_options=option_count,
    )
    plan = ImportPlan(
        restaurants=restaurants,
        remove_restaurant_ids=removed,
        menu=menu,
        menu_restaurant_ids=list(final_names) if menu else [],
        entries=entries,
        service_modes=service_modes,
        version=state.next_version,
    )
    return plan, summary


def _keep_current_modifiers(
    menu: ParsedMenu, state: CurrentState, issues: Issues
) -> int:
    """Without an options file, products keep the options they have now."""

    kept = count = 0
    for product in menu.products.values():
        found = False
        for variant in product.variants.values():
            groups = state.variant_groups.get(
                variant.id, state.product_groups.get(product.id, [])
            )
            variant.modifier_groups = groups
            found = found or bool(groups)
            count += sum(len(group.get("options", [])) for group in groups)
        kept += found
    if kept:
        issues.warnings.append(
            Issue(
                "menu",
                f"No options file: {kept} products keep their current options.",
            )
        )
    return count


def _entries(menu: ParsedMenu, restaurant_ids: list[str]) -> list[MenuEntry]:
    entries: list[MenuEntry] = []
    for product in menu.products.values():
        for variant in product.variants.values():
            for restaurant_id in restaurant_ids:
                price = variant.prices.get(restaurant_id, variant.prices.get(None))
                if price is not None:
                    entries.append(
                        MenuEntry(restaurant_id, product.id, variant.id, price)
                    )
    return entries
