from __future__ import annotations

from dataclasses import dataclass, field
import logging
from datetime import datetime, timezone
from decimal import Decimal

from app.core.errors import ApplicationError
from app.features.ingredients.models import option_key
from app.features.menu.models import (
    CategoryRecord,
    IngredientRecord,
    MenuEntryRecord,
    ModifierGroupRecord,
    OptionRecord,
    ProductRecord,
    RecommendationRecord,
    ReleaseRecord,
    VariantRecord,
)
from app.features.menu.ports import MenuRepository
from app.features.menu.schemas import (
    ConfigurationCheckRequest,
    ConfigurationCheckResponse,
    ConfigurationIssue,
    Ingredient,
    MenuCategory,
    MenuProductSummary,
    MenuResponse,
    MenuSection,
    ModifierGroup,
    ModifierOption,
    Money,
    ProductDetailResponse,
    ProductVariant,
    RecipePart,
    Recommendation,
)
from app.features.restaurants.service import RestaurantNotFoundError

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class PricedConfiguration:
    """A configured product; `unit_price` is None when there are issues."""

    product_name: str | None = None
    variant_name: str | None = None
    options: list[str] = field(default_factory=list)
    unit_price: Decimal | None = None
    currency: str = "USD"
    issues: list[ConfigurationIssue] = field(default_factory=list)


class MenuProductNotFoundError(ApplicationError):
    status_code = 404
    code = "menu_product_not_found"
    message = "Menu product not found."


class MenuService:
    """Application workflow for store menus and product detail."""

    def __init__(self, repository: MenuRepository) -> None:
        self._repository = repository

    async def get_menu(self, restaurant_id: str) -> MenuResponse:
        if not await self._repository.restaurant_exists(restaurant_id):
            raise RestaurantNotFoundError

        active_catalog = await self._repository.get_active_catalog(restaurant_id)
        if active_catalog is None:
            return _empty_menu(restaurant_id)

        release = await self._repository.get_release(active_catalog.active_release_id)
        if release is None or release.status != "published":
            logger.warning(
                "Active catalog release is unavailable restaurantId=%s releaseId=%s",
                restaurant_id,
                active_catalog.active_release_id,
            )
            return _empty_menu(restaurant_id)

        products = await self._repository.list_products(release.id)
        entries = await self._repository.list_entries(restaurant_id, release.id)
        entry_map = _entry_map(entries)
        now = datetime.now(timezone.utc)
        currency = _resolve_currency(entries)

        category_map = {
            category.id: category
            for category in release.categories
        }
        items_by_category: dict[str, list[MenuProductSummary]] = {
            category.id: [] for category in release.categories
        }
        for product in products:
            summary = _to_summary(product, entry_map, now)
            for category_id in product.category_ids:
                if category_id in items_by_category:
                    items_by_category[category_id].append(summary)

        categories = [
            _to_category(category)
            for category in sorted(
                release.categories,
                key=lambda item: (item.display_order, item.name),
            )
        ]
        sections = [
            MenuSection(
                category=_to_category(category_map[category_id]),
                items=items_by_category[category_id],
            )
            for category_id in [
                category.id
                for category in sorted(
                    release.categories,
                    key=lambda item: (item.display_order, item.name),
                )
            ]
            if items_by_category[category_id]
        ]

        return MenuResponse(
            restaurant_id=restaurant_id,
            release_id=release.id,
            version=release.version,
            currency=currency,
            categories=categories,
            sections=sections,
        )

    async def get_product(
        self,
        restaurant_id: str,
        product_id: str,
    ) -> ProductDetailResponse:
        if not await self._repository.restaurant_exists(restaurant_id):
            raise RestaurantNotFoundError

        active_catalog = await self._repository.get_active_catalog(restaurant_id)
        if active_catalog is None:
            raise MenuProductNotFoundError

        release = await self._repository.get_release(active_catalog.active_release_id)
        if release is None or release.status != "published":
            raise MenuProductNotFoundError

        product = await self._repository.get_product(release.id, product_id)
        if product is None:
            raise MenuProductNotFoundError

        entries = await self._repository.list_entries(restaurant_id, release.id)
        entry_map = _entry_map(entries)
        now = datetime.now(timezone.utc)
        currency = _resolve_currency(entries)

        variants = [variant for variant in product.variants if variant.status == "active"]
        ingredients = await self._repository.option_ingredients(
            [
                option.name
                for variant in variants
                for group in variant.modifier_groups
                for option in group.options
            ]
        )
        recipe = await self._repository.get_recipe(product_id)

        return ProductDetailResponse(
            restaurant_id=restaurant_id,
            release_id=release.id,
            currency=currency,
            product=_to_summary(product, entry_map, now),
            variants=[
                _to_variant(
                    variant,
                    entry_map.get((product.product_id, variant.variant_id)),
                    now,
                    ingredients,
                )
                for variant in variants
            ],
            recipe_style=recipe.style if recipe else None,
            recipe=[
                RecipePart(
                    ingredient=_to_ingredient(part.ingredient) if part.ingredient else None,
                    option_group=part.option_group,
                    label=part.label,
                    place=part.place,
                    size=part.size,
                )
                for part in (recipe.parts if recipe else [])
            ],
        )


    async def check_configuration(
        self,
        restaurant_id: str,
        product_id: str,
        request: ConfigurationCheckRequest,
    ) -> ConfigurationCheckResponse:
        """Validate a configuration against the published catalog structure.

        Checks the variant, its store availability/fulfillment mode, and the
        modifier selections against group/option constraints. It does not
        price the configuration; price arithmetic is not yet approved.
        """

        if not await self._repository.restaurant_exists(restaurant_id):
            raise RestaurantNotFoundError
        active_catalog = await self._repository.get_active_catalog(restaurant_id)
        if active_catalog is None:
            raise MenuProductNotFoundError
        release = await self._repository.get_release(active_catalog.active_release_id)
        if release is None or release.status != "published":
            raise MenuProductNotFoundError
        product = await self._repository.get_product(release.id, product_id)
        if product is None:
            raise MenuProductNotFoundError

        issues = _configuration_issues(
            product,
            _entry_map(await self._repository.list_entries(restaurant_id, release.id)),
            request,
            datetime.now(timezone.utc),
        )
        return ConfigurationCheckResponse(
            restaurant_id=restaurant_id,
            release_id=release.id,
            product_id=product.product_id,
            variant_id=request.variant_id,
            valid=not issues,
            issues=issues,
        )


    async def price_configurations(
        self,
        restaurant_id: str,
        configurations: list[tuple[str, ConfigurationCheckRequest]],
    ) -> list[PricedConfiguration]:
        """Validate and price (product ID, configuration) pairs, in order.

        The unit price is the restaurant's variant price plus each selected
        option's adjustment times its quantity.
        """

        product_ids = sorted({product_id for product_id, _ in configurations})
        products: dict[str, ProductRecord] = {}
        entry_map: dict[tuple[str, str], MenuEntryRecord] = {}
        active_catalog = await self._repository.get_active_catalog(restaurant_id)
        release = (
            await self._repository.get_release(active_catalog.active_release_id)
            if active_catalog is not None
            else None
        )
        if release is not None and release.status == "published":
            products = {
                product.product_id: product
                for product in await self._repository.get_products(
                    release.id, product_ids
                )
            }
            entry_map = _entry_map(
                await self._repository.list_entries(
                    restaurant_id, release.id, product_ids
                )
            )
        now = datetime.now(timezone.utc)
        return [
            _price_configuration(products.get(product_id), entry_map, request, now)
            for product_id, request in configurations
        ]


def _price_configuration(
    product: ProductRecord | None,
    entry_map: dict[tuple[str, str], MenuEntryRecord],
    request: ConfigurationCheckRequest,
    now: datetime,
) -> PricedConfiguration:
    if product is None:
        return PricedConfiguration(
            issues=[
                ConfigurationIssue(
                    code="product_not_found",
                    message="This item is not on this restaurant's menu.",
                )
            ]
        )
    issues = _configuration_issues(product, entry_map, request, now)
    if issues:
        return PricedConfiguration(product_name=product.name, issues=issues)

    variants = [v for v in product.variants if v.status == "active"]
    variant = next(v for v in variants if v.variant_id == request.variant_id)
    entry = entry_map[(product.product_id, variant.variant_id)]
    unit_price = entry.price.amount
    options: list[str] = []
    chosen = {(s.group_id, s.option_id): s.quantity for s in request.selections}
    for group in sorted(variant.modifier_groups, key=lambda g: g.display_order):
        for option in sorted(group.options, key=lambda o: o.display_order):
            quantity = chosen.get((group.group_id, option.option_id))
            if quantity is None:
                continue
            if option.price_adjustment is not None:
                unit_price += option.price_adjustment.amount * quantity
            options.append(
                f"{option.name} x{quantity}" if quantity > 1 else option.name
            )
    return PricedConfiguration(
        product_name=product.name,
        # A single variant is an implementation detail such as "Regular".
        variant_name=variant.name if len(variants) > 1 else None,
        options=options,
        unit_price=unit_price,
        currency=entry.price.currency,
    )


def _configuration_issues(
    product: ProductRecord,
    entry_map: dict[tuple[str, str], MenuEntryRecord],
    request: ConfigurationCheckRequest,
    now: datetime,
) -> list[ConfigurationIssue]:
    variant = next(
        (
            variant
            for variant in product.variants
            if variant.variant_id == request.variant_id and variant.status == "active"
        ),
        None,
    )
    if variant is None:
        return [
            ConfigurationIssue(
                code="variant_not_found",
                message="The selected variant is not offered for this product.",
            )
        ]

    issues: list[ConfigurationIssue] = []
    entry = entry_map.get((product.product_id, variant.variant_id))
    if not _entry_available(entry, now):
        issues.append(
            ConfigurationIssue(
                code="variant_unavailable",
                message="The selected variant is not available at this restaurant.",
            )
        )
    elif (
        request.fulfillment_mode is not None
        and entry is not None
        and request.fulfillment_mode not in entry.fulfillment_modes
    ):
        issues.append(
            ConfigurationIssue(
                code="fulfillment_mode_unavailable",
                message=(
                    f"The selected variant is not available for "
                    f"{request.fulfillment_mode}."
                ),
            )
        )

    groups = {group.group_id: group for group in variant.modifier_groups}
    selected: dict[str, dict[str, int]] = {}
    for selection in request.selections:
        group = groups.get(selection.group_id)
        if group is None:
            issues.append(
                ConfigurationIssue(
                    code="unknown_group",
                    message="The selection refers to a group this variant does not have.",
                    group_id=selection.group_id,
                    option_id=selection.option_id,
                )
            )
            continue
        option = next(
            (o for o in group.options if o.option_id == selection.option_id), None
        )
        if option is None:
            issues.append(
                ConfigurationIssue(
                    code="unknown_option",
                    message=f"'{group.title}' has no such option.",
                    group_id=group.group_id,
                    option_id=selection.option_id,
                )
            )
            continue
        options = selected.setdefault(group.group_id, {})
        if option.option_id in options:
            issues.append(
                ConfigurationIssue(
                    code="duplicate_option",
                    message=f"'{option.name}' is selected more than once.",
                    group_id=group.group_id,
                    option_id=option.option_id,
                )
            )
            continue
        if not option.min_quantity <= selection.quantity <= option.max_quantity:
            issues.append(
                ConfigurationIssue(
                    code="option_quantity_out_of_range",
                    message=(
                        f"'{option.name}' quantity must be between "
                        f"{option.min_quantity} and {option.max_quantity}."
                    ),
                    group_id=group.group_id,
                    option_id=option.option_id,
                )
            )
        options[option.option_id] = selection.quantity

    for group in sorted(variant.modifier_groups, key=lambda g: g.display_order):
        # Selection count is the sum of option quantities. Every seeded option
        # has quantity bounds 1..1, so this equals the number of options chosen.
        count = sum(selected.get(group.group_id, {}).values())
        if count < group.min_select:
            issues.append(
                ConfigurationIssue(
                    code="too_few_selections",
                    message=f"Choose at least {group.min_select} for '{group.title}'.",
                    group_id=group.group_id,
                )
            )
        elif count > group.max_select:
            issues.append(
                ConfigurationIssue(
                    code="too_many_selections",
                    message=f"Choose at most {group.max_select} for '{group.title}'.",
                    group_id=group.group_id,
                )
            )
    return issues


def _empty_menu(restaurant_id: str) -> MenuResponse:
    return MenuResponse(
        restaurant_id=restaurant_id,
        release_id=None,
        version=None,
        currency="USD",
        categories=[],
        sections=[],
    )


def _entry_map(
    entries: list[MenuEntryRecord],
) -> dict[tuple[str, str], MenuEntryRecord]:
    return {
        (entry.product_id, entry.variant_id): entry
        for entry in entries
    }


def _resolve_currency(entries: list[MenuEntryRecord]) -> str:
    for entry in entries:
        if entry.price.currency:
            return entry.price.currency
    return "USD"


def _to_summary(
    product: ProductRecord,
    entry_map: dict[tuple[str, str], MenuEntryRecord],
    now: datetime,
) -> MenuProductSummary:
    active_variants = [
        variant for variant in product.variants if variant.status == "active"
    ]
    entries = [
        entry
        for variant in active_variants
        if (
            entry := entry_map.get((product.product_id, variant.variant_id))
        )
        is not None
    ]
    available_entries = [
        entry for entry in entries if _entry_available(entry, now)
    ]
    cheapest_entry = (
        min(available_entries, key=lambda entry: entry.price.amount)
        if available_entries
        else None
    )
    from_price = (
        Money(
            amount=cheapest_entry.price.amount,
            currency=cheapest_entry.price.currency,
        )
        if cheapest_entry is not None
        else None
    )
    return MenuProductSummary(
        id=product.product_id,
        name=product.name,
        description=product.description or "",
        media_refs=product.media_refs,
        category_ids=product.category_ids,
        display_order=product.display_order,
        status=product.status,
        from_price=from_price,
        variant_count=len(active_variants),
        available=bool(available_entries),
    )


def _to_variant(
    variant: VariantRecord,
    entry: MenuEntryRecord | None,
    now: datetime,
    ingredients: dict[str, IngredientRecord],
) -> ProductVariant:
    return ProductVariant(
        id=variant.variant_id,
        name=variant.name,
        status=variant.status,
        price=(
            Money(amount=entry.price.amount, currency=entry.price.currency)
            if entry is not None
            else None
        ),
        available=_entry_available(entry, now),
        fulfillment_modes=entry.fulfillment_modes if entry is not None else [],
        modifier_groups=[
            _to_modifier_group(group, ingredients) for group in variant.modifier_groups
        ],
        recommendations=[
            _to_recommendation(recommendation)
            for recommendation in variant.recommendations
        ],
    )


def _to_category(category: CategoryRecord) -> MenuCategory:
    return MenuCategory(
        id=category.id,
        name=category.name,
        display_order=category.display_order,
        parent_id=category.parent_id,
        media_refs=category.media_refs,
    )


def _to_modifier_group(
    group: ModifierGroupRecord, ingredients: dict[str, IngredientRecord]
) -> ModifierGroup:
    return ModifierGroup(
        id=group.group_id,
        slot_key=group.slot_key,
        title=group.title,
        presentation_hint=group.presentation_hint or "cards",
        required=group.min_select > 0,
        min_select=group.min_select,
        max_select=group.max_select,
        display_order=group.display_order,
        options=[_to_option(option, ingredients) for option in group.options],
    )


def _to_ingredient(ingredient: IngredientRecord) -> Ingredient:
    return Ingredient(**ingredient.model_dump())


def _to_option(
    option: OptionRecord, ingredients: dict[str, IngredientRecord]
) -> ModifierOption:
    ingredient = ingredients.get(option_key(option.name))
    return ModifierOption(
        id=option.option_id,
        name=option.name,
        price_adjustment=(
            Money(
                amount=option.price_adjustment.amount,
                currency=option.price_adjustment.currency,
            )
            if option.price_adjustment is not None
            else None
        ),
        default_selected=option.default_selected,
        min_quantity=option.min_quantity,
        max_quantity=option.max_quantity,
        display_order=option.display_order,
        ingredient=_to_ingredient(ingredient) if ingredient is not None else None,
    )


def _to_recommendation(recommendation: RecommendationRecord) -> Recommendation:
    return Recommendation(
        product_id=recommendation.product_id,
        variant_id=recommendation.variant_id,
        display_order=recommendation.display_order,
    )


def _entry_available(entry: MenuEntryRecord | None, now: datetime) -> bool:
    if entry is None:
        return False
    if entry.effective_from is not None and now < entry.effective_from:
        return False
    if entry.effective_to is not None and now > entry.effective_to:
        return False
    if entry.availability:
        if "available" in entry.availability:
            return bool(entry.availability["available"])
        if "isAvailable" in entry.availability:
            return bool(entry.availability["isAvailable"])
        if isinstance(entry.availability.get("status"), str):
            return entry.availability["status"] in {
                "active",
                "available",
                "in_stock",
            }
    return True
