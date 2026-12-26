"""Adding and editing single restaurants, products, and prices in the CMS.

Edits change the live (published) catalog release in place. A CSV import
replaces it; an edit based on the replaced release is refused with
`edit_conflict` instead of being applied to the wrong menu.
"""

from __future__ import annotations

from dataclasses import replace
from decimal import Decimal
from typing import Any

from app.core.errors import ApplicationError
from app.features.catalog_admin.models import (
    PriceChange,
    PriceSheet,
    Product,
    Release,
    Restaurant,
    RestaurantFields,
)
from app.features.catalog_admin.options import OptionsError, apply_groups, changes_summary
from app.features.catalog_admin.ports import CatalogAdminRepository
from app.features.catalog_admin.repository import now_text
from app.features.catalog_admin.schemas import (
    PricesUpdateRequest,
    ProductCreateRequest,
    ProductOptionsRequest,
    ProductStatusRequest,
    ProductUpdateRequest,
    RestaurantCreateRequest,
    RestaurantUpdateRequest,
)
from app.features.catalog_import.rules import make_id, variant_document, variant_id
from app.features.restaurants.service import RestaurantNotFoundError


class EditConflictError(ApplicationError):
    status_code = 409
    code = "edit_conflict"
    message = (
        "This was changed by someone else or replaced by an import. "
        "Reload and try again."
    )


class CatalogUnavailableError(ApplicationError):
    status_code = 409
    code = "catalog_unavailable"
    message = "There is no published menu yet. Import one first."


class ProductNotFoundError(ApplicationError):
    status_code = 404
    code = "product_not_found"
    message = "The product does not exist on the current menu."


class ProductExistsError(ApplicationError):
    status_code = 409
    code = "product_exists"
    message = "A product with this ID already exists. Choose another ID or name."


class RestaurantExistsError(ApplicationError):
    status_code = 409
    code = "restaurant_exists"
    message = "A restaurant with this ID already exists. Choose another ID or name."


class InvalidEditError(ApplicationError):
    status_code = 422
    code = "invalid_edit"
    message = "The change is not valid."


class CatalogAdminService:
    def __init__(self, repository: CatalogAdminRepository) -> None:
        self._repository = repository

    # --- Reads -------------------------------------------------------------

    async def catalog(self) -> tuple[Release, list[Product]]:
        release = await self._release()
        return release, await self._repository.list_products(release.id)

    async def restaurants(self) -> list[Restaurant]:
        return await self._repository.list_restaurants()

    async def restaurant(self, restaurant_id: str) -> Restaurant:
        restaurant = await self._repository.get_restaurant(restaurant_id)
        if restaurant is None:
            raise RestaurantNotFoundError
        return restaurant

    async def prices(self, restaurant_id: str) -> PriceSheet:
        restaurant = await self.restaurant(restaurant_id)
        release, products = await self.catalog()
        prices = await self._repository.list_prices(restaurant_id, release.id)
        return PriceSheet(restaurant, release, products, prices)

    # --- Products ----------------------------------------------------------

    async def create_product(self, request: ProductCreateRequest, *, actor_id: str) -> Product:
        release = await self._release(request.release_id)
        product_id = request.product_id or make_id(request.name)
        if not product_id:
            raise InvalidEditError("Use letters or numbers in the product name.")
        if await self._repository.get_product(release.id, product_id) is not None:
            raise ProductExistsError
        products = await self._repository.list_products(release.id)
        category_id, new_categories = _category(release, request.category_name)

        taken = _variant_ids(products)
        variants: list[dict[str, Any]] = []
        prices: list[PriceChange] = []
        for item in request.variants:
            new_id = variant_id(product_id, item.name)
            if new_id in taken:
                raise InvalidEditError(f"The variant name {item.name!r} is already used.")
            taken.add(new_id)
            variants.append(variant_document(new_id, item.name, []))
            prices.append(PriceChange(product_id, new_id, item.amount, item.available))

        restaurant_ids = await self._sell_at(release, request.restaurant_ids)
        product = Product(
            product_id=product_id,
            name=request.name,
            description=request.description,
            category_id=category_id,
            display_order=max((p.display_order for p in products), default=0) + 1,
            status="active",
            variants=variants,
            updated_at=now_text(),
        )
        saved = await self._repository.create_product(
            release=release,
            product=product,
            new_categories=new_categories,
            prices=prices,
            restaurant_ids=restaurant_ids,
            actor_id=actor_id,
            summary={
                "name": product.name,
                "categoryId": category_id,
                "variants": [v["name"] for v in variants],
                "restaurants": len(restaurant_ids),
            },
        )
        if not saved:
            raise EditConflictError
        return product

    async def update_product(
        self, product_id: str, request: ProductUpdateRequest, *, actor_id: str
    ) -> Product:
        release = await self._release(request.release_id)
        current = await self._current_product(release, product_id, request.updated_at)
        products = await self._repository.list_products(release.id)
        category_id, new_categories = _category(release, request.category_name)

        existing = {variant["variantId"]: variant for variant in current.variants}
        taken = _variant_ids(products)
        renamed: dict[str, dict[str, Any]] = {}
        added: list[dict[str, Any]] = []
        prices: list[PriceChange] = []
        for item in request.variants:
            if item.variant_id is not None:
                if item.variant_id not in existing:
                    raise InvalidEditError(f"Unknown variant {item.variant_id!r}.")
                if item.variant_id in renamed:
                    raise InvalidEditError(f"The variant {item.variant_id!r} is listed twice.")
                renamed[item.variant_id] = {**existing[item.variant_id], "name": item.name}
                continue
            new_id = variant_id(product_id, item.name)
            if new_id in taken:
                raise InvalidEditError(f"The variant name {item.name!r} is already used.")
            taken.add(new_id)
            added.append(variant_document(new_id, item.name, []))
            prices.append(PriceChange(product_id, new_id, item.amount, item.available))

        # Variants left out of the request stay as they are.
        variants = [renamed.get(v["variantId"], v) for v in current.variants] + added
        product = replace(
            current,
            name=request.name,
            description=request.description,
            category_id=category_id,
            display_order=(
                request.display_order
                if request.display_order is not None
                else current.display_order
            ),
            variants=variants,
            updated_at=now_text(),
        )
        restaurant_ids: list[str] = []
        if added:
            # New variants are sold where the product is already sold.
            restaurant_ids = await self._repository.restaurants_selling(
                release.id, product_id
            ) or await self._sell_at(release, None)
        saved = await self._repository.update_product(
            release=release,
            product=product,
            expected_updated_at=request.updated_at,
            new_categories=new_categories,
            prices=prices,
            restaurant_ids=restaurant_ids,
            action="product.updated",
            actor_id=actor_id,
            summary=_changes(
                {
                    "name": (current.name, product.name),
                    "description": (current.description, product.description),
                    "categoryId": (current.category_id, product.category_id),
                    "displayOrder": (current.display_order, product.display_order),
                    "variants": (
                        [v["name"] for v in current.variants],
                        [v["name"] for v in product.variants],
                    ),
                }
            ),
        )
        if not saved:
            raise EditConflictError
        return product

    async def set_product_status(
        self, product_id: str, request: ProductStatusRequest, *, actor_id: str
    ) -> Product:
        release = await self._release(request.release_id)
        current = await self._current_product(release, product_id, request.updated_at)
        product = replace(current, status=request.status, updated_at=now_text())
        saved = await self._repository.update_product(
            release=release,
            product=product,
            expected_updated_at=request.updated_at,
            new_categories=None,
            prices=[],
            restaurant_ids=[],
            action="product.status_changed",
            actor_id=actor_id,
            summary={"status": {"from": current.status, "to": product.status}},
        )
        if not saved:
            raise EditConflictError
        return product

    async def set_product_options(
        self, product_id: str, request: ProductOptionsRequest, *, actor_id: str
    ) -> Product:
        """Replace every option group of a product; prices and details stay."""

        release = await self._release(request.release_id)
        current = await self._current_product(release, product_id, request.updated_at)
        try:
            variants = apply_groups(
                current.variants,
                [group.to_edit() for group in request.groups],
                await self._repository.shared_lists(),
            )
        except OptionsError as error:
            raise InvalidEditError(str(error)) from error
        product = replace(current, variants=variants, updated_at=now_text())
        saved = await self._repository.update_product(
            release=release,
            product=product,
            expected_updated_at=request.updated_at,
            new_categories=None,
            prices=[],
            restaurant_ids=[],
            action="product.options_updated",
            actor_id=actor_id,
            summary=changes_summary(current.variants, variants),
        )
        if not saved:
            raise EditConflictError
        return product

    # --- Prices ------------------------------------------------------------

    async def set_prices(
        self, restaurant_id: str, request: PricesUpdateRequest, *, actor_id: str
    ) -> PriceSheet:
        restaurant = await self.restaurant(restaurant_id)
        release = await self._release(request.release_id)
        products = await self._repository.list_products(release.id)
        owners = {
            variant["variantId"]: product.product_id
            for product in products
            for variant in product.variants
        }
        changes: list[PriceChange] = []
        seen: set[str] = set()
        for item in request.prices:
            if item.variant_id not in owners:
                raise InvalidEditError(f"Unknown variant {item.variant_id!r}.")
            if item.variant_id in seen:
                raise InvalidEditError(f"The variant {item.variant_id!r} is listed twice.")
            seen.add(item.variant_id)
            changes.append(
                PriceChange(
                    owners[item.variant_id],
                    item.variant_id,
                    Decimal(item.price),
                    item.available,
                )
            )

        restaurant_ids = [restaurant_id]
        if request.apply_to_all_restaurants:
            restaurant_ids += [
                r.id
                for r in await self._repository.list_restaurants()
                if r.active_release_id == release.id and r.id != restaurant_id
            ]
        before = {
            price.variant_id: price
            for price in await self._repository.list_prices(restaurant_id, release.id)
        }
        saved = await self._repository.set_prices(
            release_id=release.id,
            prices=changes,
            restaurant_ids=restaurant_ids,
            actor_id=actor_id,
            resource_id=None if request.apply_to_all_restaurants else restaurant_id,
            summary={
                "restaurants": restaurant_ids,
                "prices": [
                    {
                        "variantId": change.variant_id,
                        "price": f"{change.amount:.2f}",
                        "available": change.available,
                        **(
                            {
                                "previousPrice": f"{before[change.variant_id].amount:.2f}",
                                "previousAvailable": before[change.variant_id].available,
                            }
                            if change.variant_id in before
                            else {}
                        ),
                    }
                    for change in changes
                ],
            },
        )
        if not saved:
            raise EditConflictError
        prices = await self._repository.list_prices(restaurant_id, release.id)
        return PriceSheet(restaurant, release, products, prices)

    # --- Restaurants -------------------------------------------------------

    async def create_restaurant(
        self, request: RestaurantCreateRequest, *, actor_id: str
    ) -> Restaurant:
        restaurant_id = request.id or make_id(request.name)
        if not restaurant_id:
            raise InvalidEditError("Use letters or numbers in the restaurant name.")
        if await self._repository.get_restaurant(restaurant_id) is not None:
            raise RestaurantExistsError
        copy_from = request.copy_menu_from
        if copy_from is not None:
            source = await self._repository.get_restaurant(copy_from)
            if source is None or source.active_release_id is None:
                raise InvalidEditError(
                    f"{copy_from!r} has no menu to copy. Choose another restaurant."
                )
        release = await self._repository.active_release()
        fields = request.to_fields()
        saved = await self._repository.create_restaurant(
            restaurant_id=restaurant_id,
            fields=fields,
            copy_menu_from=copy_from,
            release_id=release.id if release else None,
            actor_id=actor_id,
            summary={"name": fields.name, "copyMenuFrom": copy_from},
        )
        if not saved:
            raise RestaurantExistsError
        return await self.restaurant(restaurant_id)

    async def update_restaurant(
        self, restaurant_id: str, request: RestaurantUpdateRequest, *, actor_id: str
    ) -> Restaurant:
        current = await self.restaurant(restaurant_id)
        if current.updated_at != request.updated_at:
            raise EditConflictError
        fields = request.to_fields()
        saved = await self._repository.update_restaurant(
            restaurant_id=restaurant_id,
            fields=fields,
            expected_updated_at=request.updated_at,
            actor_id=actor_id,
            summary=_changes(_restaurant_diff(current, fields)),
        )
        if not saved:
            raise EditConflictError
        return await self.restaurant(restaurant_id)

    # --- Helpers -----------------------------------------------------------

    async def _release(self, expected_id: str | None = None) -> Release:
        release = await self._repository.active_release()
        if release is None:
            raise CatalogUnavailableError
        if expected_id is not None and release.id != expected_id:
            raise EditConflictError
        return release

    async def _current_product(
        self, release: Release, product_id: str, updated_at: str
    ) -> Product:
        product = await self._repository.get_product(release.id, product_id)
        if product is None:
            raise ProductNotFoundError
        if product.updated_at != updated_at:
            raise EditConflictError
        return product

    async def _sell_at(self, release: Release, requested: list[str] | None) -> list[str]:
        restaurants = await self._repository.list_restaurants()
        if not requested:
            return [r.id for r in restaurants if r.active_release_id == release.id]
        known = {r.id for r in restaurants}
        unknown = [r for r in dict.fromkeys(requested) if r not in known]
        if unknown:
            raise InvalidEditError(f"Unknown restaurants: {', '.join(unknown)}.")
        return list(dict.fromkeys(requested))


def _category(release: Release, name: str) -> tuple[str, list[dict[str, Any]] | None]:
    """The category ID for `name`, and the new category list if it is new."""

    category_id = make_id(name)
    if not category_id:
        raise InvalidEditError("Use letters or numbers in the category name.")
    if any(category.get("id") == category_id for category in release.categories):
        return category_id, None
    order = max((c.get("displayOrder", 0) for c in release.categories), default=0) + 1
    return category_id, [
        *release.categories,
        {"id": category_id, "name": name, "displayOrder": order},
    ]


def _variant_ids(products: list[Product]) -> set[str]:
    return {variant["variantId"] for product in products for variant in product.variants}


def _changes(pairs: dict[str, tuple[Any, Any]]) -> dict[str, Any]:
    """Only the fields that changed, as `{field: {from, to}}`."""

    return {
        field: {"from": before, "to": after}
        for field, (before, after) in pairs.items()
        if before != after
    }


def _restaurant_diff(current: Restaurant, fields: RestaurantFields) -> dict[str, tuple[Any, Any]]:
    return {
        "name": (current.name, fields.name),
        "status": (current.status, fields.status),
        "addressLine": (current.address_line, fields.address_line),
        "city": (current.city, fields.city),
        "state": (current.state, fields.state),
        "postalCode": (current.postal_code, fields.postal_code),
        "country": (current.country, fields.country),
        "timezone": (current.timezone, fields.timezone),
        "latitude": (current.latitude, fields.latitude),
        "longitude": (current.longitude, fields.longitude),
        "hoursText": (current.hours_text, fields.hours_text),
        "serviceModes": (current.service_modes, fields.service_modes),
    }
