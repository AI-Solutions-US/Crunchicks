import asyncio
from decimal import Decimal

from fastapi.testclient import TestClient
import pytest

from app.core.config import Settings
from app.db.errors import DatabaseUnavailableError
from app.features.menu.dependencies import get_menu_service
from app.features.menu.models import (
    ActiveCatalogRecord,
    CategoryRecord,
    MenuEntryRecord,
    ModifierGroupRecord,
    MoneyRecord,
    OptionRecord,
    PriceAdjustmentRecord,
    ProductRecord,
    ReleaseRecord,
    VariantRecord,
)
from app.features.menu.service import MenuProductNotFoundError, MenuService
from app.features.restaurants.service import RestaurantNotFoundError
from app.main import create_app


class FakeDatabase:
    async def connect(self) -> None:
        return None

    async def ping(self) -> None:
        return None

    async def close(self) -> None:
        return None


class FakeMenuRepository:
    def __init__(
        self,
        *,
        restaurant_exists: bool = True,
        active_release_id: str | None = "release-1",
        release: ReleaseRecord | None = None,
        products: list[ProductRecord] | None = None,
        entries: list[MenuEntryRecord] | None = None,
        fail: bool = False,
    ) -> None:
        self._restaurant_exists = restaurant_exists
        self._active_release_id = active_release_id
        self._release = release
        self._products = products or []
        self._entries = entries or []
        self._fail = fail

    async def restaurant_exists(self, restaurant_id: str) -> bool:
        if self._fail:
            raise DatabaseUnavailableError
        return self._restaurant_exists

    async def get_active_catalog(
        self,
        restaurant_id: str,
    ) -> ActiveCatalogRecord | None:
        if self._active_release_id is None:
            return None
        return ActiveCatalogRecord(
            active_release_id=self._active_release_id,
        )

    async def get_release(self, release_id: str) -> ReleaseRecord | None:
        return self._release

    async def list_products(self, release_id: str) -> list[ProductRecord]:
        return self._products

    async def get_product(
        self,
        release_id: str,
        product_id: str,
    ) -> ProductRecord | None:
        return next(
            (
                product
                for product in self._products
                if product.product_id == product_id
            ),
            None,
        )

    async def list_entries(
        self,
        restaurant_id: str,
        release_id: str,
    ) -> list[MenuEntryRecord]:
        return self._entries

    async def option_ingredients(self, option_names: list[str]) -> dict:
        return {}

    async def get_recipe(self, product_id: str) -> None:
        return None


def _money(amount: str) -> MoneyRecord:
    return MoneyRecord(amount=Decimal(amount), currency="USD")


def _option(
    option_id: str,
    name: str,
    *,
    price: str | None = None,
    display_order: int = 0,
) -> OptionRecord:
    return OptionRecord(
        option_id=option_id,
        name=name,
        display_order=display_order,
        default_selected=False,
        min_quantity=1,
        max_quantity=1,
        price_adjustment=(
            PriceAdjustmentRecord(
                amount=Decimal(price),
                currency="USD",
                type="per_unit",
            )
            if price is not None
            else None
        ),
    )


def _group(
    group_id: str,
    title: str,
    options: list[OptionRecord],
    *,
    min_select: int,
    max_select: int,
) -> ModifierGroupRecord:
    return ModifierGroupRecord(
        group_id=group_id,
        slot_key=group_id,
        title=title,
        presentation_hint="radio",
        min_select=min_select,
        max_select=max_select,
        display_order=0,
        options=options,
    )


def _variant(
    variant_id: str,
    name: str,
    *,
    groups: list[ModifierGroupRecord] | None = None,
) -> VariantRecord:
    return VariantRecord(
        variant_id=variant_id,
        name=name,
        status="active",
        modifier_groups=groups or [],
        recommendations=[],
    )


def _product(
    product_id: str,
    name: str,
    variants: list[VariantRecord],
) -> ProductRecord:
    return ProductRecord(
        release_id="release-1",
        product_id=product_id,
        name=name,
        description=f"{name} description",
        media_refs=[],
        category_ids=["combo-meals"],
        display_order=0,
        status="active",
        variants=variants,
    )


def _release() -> ReleaseRecord:
    return ReleaseRecord(
        id="release-1",
        scope_id="global",
        version=1,
        status="published",
        categories=[
            CategoryRecord(
                id="combo-meals",
                name="Combo Meals",
                display_order=1,
            ),
            CategoryRecord(
                id="sides",
                name="Sides",
                display_order=2,
            ),
        ],
    )


def _entry(
    product_id: str,
    variant_id: str,
    amount: str,
    *,
    available: bool = True,
) -> MenuEntryRecord:
    return MenuEntryRecord(
        restaurant_id="7th-ave",
        release_id="release-1",
        product_id=product_id,
        variant_id=variant_id,
        price=_money(amount),
        availability={"available": available},
        fulfillment_modes=["pickup", "delivery"],
    )


def _repository(
    *,
    restaurant_exists: bool = True,
    active_release_id: str | None = "release-1",
    fail: bool = False,
) -> FakeMenuRepository:
    protein_group = _group(
        "protein",
        "Protein",
        [
            _option("grilled-chicken", "Grilled Chicken"),
            _option("lamb", "Lamb", price="3.00"),
        ],
        min_select=1,
        max_select=1,
    )
    sauce_group = _group(
        "dipping-sauce",
        "Dipping Sauce",
        [
            _option("spicy-garlic", "Spicy Garlic"),
            _option("buffalo", "Buffalo"),
        ],
        min_select=2,
        max_select=2,
    )
    loaded_fries = _product(
        "loaded-fries",
        "Loaded Fries",
        [
            _variant(
                "combo",
                "Combo",
                groups=[protein_group, sauce_group],
            ),
            _variant("loaded-fries-only", "Loaded Fries Only"),
        ],
    )
    fish_sandwich = _product(
        "fish-sandwich",
        "Fish Sandwich",
        [_variant("sandwich-only", "Sandwich Only")],
    )
    unavailable_product = _product(
        "classic-nuggets",
        "Classic Nuggets",
        [_variant("6-pc-combo", "6 Pc Combo")],
    )
    return FakeMenuRepository(
        restaurant_exists=restaurant_exists,
        active_release_id=active_release_id,
        release=_release(),
        products=[loaded_fries, fish_sandwich, unavailable_product],
        entries=[
            _entry("loaded-fries", "combo", "10.89"),
            _entry("loaded-fries", "loaded-fries-only", "10.89"),
            _entry("fish-sandwich", "sandwich-only", "8.89", available=False),
        ],
        fail=fail,
    )


def _service(repository: FakeMenuRepository | None = None) -> MenuService:
    return MenuService(repository or _repository())


def _app(service: MenuService | None = None):
    app = create_app(
        settings=Settings(_env_file=None),
        database=FakeDatabase(),
    )
    app.dependency_overrides[get_menu_service] = lambda: service or _service()
    return app


def test_menu_groups_products_and_uses_available_prices() -> None:
    response = asyncio.run(_service().get_menu("7th-ave"))

    assert response.restaurant_id == "7th-ave"
    assert response.release_id == "release-1"
    assert response.currency == "USD"
    assert [category.id for category in response.categories] == [
        "combo-meals",
        "sides",
    ]
    assert len(response.sections) == 1
    assert response.sections[0].category.name == "Combo Meals"
    items = {item.id: item for item in response.sections[0].items}
    assert items["loaded-fries"].available is True
    assert items["loaded-fries"].from_price is not None
    assert items["loaded-fries"].from_price.amount == Decimal("10.89")
    assert items["fish-sandwich"].available is False
    assert items["fish-sandwich"].from_price is None
    assert items["classic-nuggets"].available is False


def test_menu_returns_empty_when_restaurant_has_no_active_catalog() -> None:
    response = asyncio.run(
        _service(_repository(active_release_id=None)).get_menu("7th-ave")
    )

    assert response.release_id is None
    assert response.version is None
    assert response.categories == []
    assert response.sections == []


def test_menu_rejects_unknown_restaurant() -> None:
    with pytest.raises(RestaurantNotFoundError):
        asyncio.run(
            _service(_repository(restaurant_exists=False)).get_menu("missing")
        )


def test_product_detail_exposes_variants_modifiers_and_unavailable_price() -> None:
    detail = asyncio.run(
        _service().get_product("7th-ave", "loaded-fries")
    )

    assert detail.product.id == "loaded-fries"
    assert len(detail.variants) == 2
    combo = detail.variants[0]
    assert combo.id == "combo"
    assert combo.available is True
    assert combo.price is not None
    assert combo.price.amount == Decimal("10.89")
    assert combo.modifier_groups[0].required is True
    assert combo.modifier_groups[0].options[1].price_adjustment is not None
    assert combo.modifier_groups[0].options[1].price_adjustment.amount == Decimal(
        "3.00"
    )

    fish = asyncio.run(
        _service().get_product("7th-ave", "fish-sandwich")
    )
    assert fish.variants[0].available is False
    assert fish.variants[0].price is not None
    assert fish.variants[0].price.amount == Decimal("8.89")


def test_product_detail_rejects_unknown_product() -> None:
    with pytest.raises(MenuProductNotFoundError):
        asyncio.run(_service().get_product("7th-ave", "missing"))


def test_menu_routes_return_camel_case_contract_and_string_money() -> None:
    app = _app()

    with TestClient(app) as client:
        menu_response = client.get("/api/v1/restaurants/7th-ave/menu")
        product_response = client.get(
            "/api/v1/restaurants/7th-ave/menu/products/loaded-fries"
        )

    assert menu_response.status_code == 200
    menu = menu_response.json()
    assert menu["restaurantId"] == "7th-ave"
    assert menu["releaseId"] == "release-1"
    assert menu["categories"][0]["displayOrder"] == 1
    section = menu["sections"][0]
    assert section["category"]["id"] == "combo-meals"
    loaded_fries = next(
        item for item in section["items"] if item["id"] == "loaded-fries"
    )
    assert loaded_fries["fromPrice"]["amount"] == "10.89"
    assert loaded_fries["variantCount"] == 2

    assert product_response.status_code == 200
    product = product_response.json()
    assert product["product"]["id"] == "loaded-fries"
    assert product["variants"][0]["modifierGroups"][0]["required"] is True
    assert (
        product["variants"][0]["modifierGroups"][0]["options"][1][
            "priceAdjustment"
        ]["amount"]
        == "3.00"
    )


def test_menu_unknown_restaurant_and_product_use_shared_error_envelope() -> None:
    app = _app()

    with TestClient(app) as client:
        missing_product = client.get(
            "/api/v1/restaurants/7th-ave/menu/products/missing"
        )

    assert missing_product.status_code == 404
    body = missing_product.json()
    assert body["error"]["code"] == "menu_product_not_found"
    assert body["error"]["message"] == "Menu product not found."

    app = _app(_service(_repository(restaurant_exists=False)))
    with TestClient(app) as client:
        missing_restaurant = client.get("/api/v1/restaurants/missing/menu")

    assert missing_restaurant.status_code == 404
    assert missing_restaurant.json()["error"]["code"] == "restaurant_not_found"


def test_database_unavailable_maps_to_service_unavailable() -> None:
    app = _app(_service(_repository(fail=True)))

    with TestClient(app) as client:
        response = client.get("/api/v1/restaurants/7th-ave/menu")

    assert response.status_code == 503
    body = response.json()
    assert body["error"]["code"] == "service_unavailable"
    assert body["error"]["message"] == "Database unavailable"


def test_openapi_exposes_menu_routes() -> None:
    app = _app()

    with TestClient(app) as client:
        schema = client.get("/openapi.json").json()

    assert "/api/v1/restaurants/{restaurant_id}/menu" in schema["paths"]
    assert (
        "/api/v1/restaurants/{restaurant_id}/menu/products/{product_id}"
        in schema["paths"]
    )
