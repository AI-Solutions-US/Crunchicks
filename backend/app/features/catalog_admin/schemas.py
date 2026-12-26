from __future__ import annotations

from decimal import Decimal
from typing import Annotated, Literal
from zoneinfo import available_timezones

from pydantic import (
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    StringConstraints,
    TypeAdapter,
    model_validator,
)
from pydantic.alias_generators import to_camel

from app.features.catalog_admin.models import Price, Product, Restaurant, RestaurantFields
from app.features.catalog_admin.options import (
    MAX_OPTIONS_PER_GROUP,
    GroupEdit,
    OptionEdit,
    read_groups,
)
from app.features.catalog_import.rules import (
    DEFAULT_TIMEZONE,
    ID_PATTERN,
    MAX_CATEGORY_NAME,
    MAX_DESCRIPTION,
    MAX_GROUP_TITLE,
    MAX_NAME,
    MAX_OPTION_NAME,
    MAX_PRICE,
    MAX_VARIANT_NAME,
)

MAX_VARIANTS = 20
MAX_PRICE_ROWS = 500
MAX_RESTAURANTS = 500
# Groups in one save, across all variants.
MAX_GROUPS = 100


def _text(max_length: int, min_length: int = 1) -> StringConstraints:
    return StringConstraints(
        strip_whitespace=True, min_length=min_length, max_length=max_length
    )


Name = Annotated[str, _text(MAX_NAME)]
VariantName = Annotated[str, _text(MAX_VARIANT_NAME)]
CategoryName = Annotated[str, _text(MAX_CATEGORY_NAME)]
Description = Annotated[str, _text(MAX_DESCRIPTION, min_length=0)]
Address = Annotated[str, _text(200)]
City = Annotated[str, _text(100)]
Region = Annotated[str, _text(50)]
PostalCode = Annotated[str, _text(20)]
HoursText = Annotated[str, _text(120, min_length=0)]
GroupTitle = Annotated[str, _text(MAX_GROUP_TITLE)]
OptionName = Annotated[str, _text(MAX_OPTION_NAME)]


CatalogId = Annotated[str, StringConstraints(pattern=ID_PATTERN.pattern)]
# A price like 5.99: two decimals, at most MAX_PRICE.
PriceText = Annotated[
    str, StringConstraints(strip_whitespace=True, pattern=r"^\d{1,5}\.\d{2}$")
]


def _amount(value: str) -> Decimal:
    amount = Decimal(value)
    if amount > MAX_PRICE:
        raise ValueError(f"Prices can be at most {MAX_PRICE}.")
    return amount


# The extra price of a choice, as an amount.
ExtraPrice = Annotated[
    Decimal, BeforeValidator(TypeAdapter(PriceText).validate_python), Field(le=MAX_PRICE)
]


class _ApiModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


# --- Responses ---------------------------------------------------------------


class CategoryResponse(_ApiModel):
    id: str
    name: str


class VariantResponse(_ApiModel):
    variant_id: str
    name: str
    option_groups: list[str] = Field(
        description="Titles of the variant's option groups."
    )


class OptionResponse(_ApiModel):
    option_id: str
    name: str
    price_adjustment: str | None = Field(description="Extra price, or null for none.")
    default_selected: bool


class OptionGroupResponse(_ApiModel):
    group_id: str
    title: str
    min_select: int
    max_select: int
    variant_ids: list[str] = Field(description="The variants that ask this group.")
    list_id: str | None = Field(description="The shared list the choices come from, if any.")
    options: list[OptionResponse]


class ProductResponse(_ApiModel):
    product_id: str
    name: str
    description: str
    category_id: str
    display_order: int
    status: str
    updated_at: str
    variants: list[VariantResponse]
    groups: list[OptionGroupResponse] = Field(
        description="The product's option groups, in display order, for the options editor."
    )

    @classmethod
    def from_product(cls, product: Product) -> ProductResponse:
        return cls(
            product_id=product.product_id,
            name=product.name,
            description=product.description,
            category_id=product.category_id,
            display_order=product.display_order,
            status=product.status,
            updated_at=product.updated_at,
            variants=[
                VariantResponse(
                    variant_id=variant["variantId"],
                    name=variant["name"],
                    option_groups=[
                        group.get("title", "") for group in variant.get("modifierGroups", [])
                    ],
                )
                for variant in product.variants
            ],
            groups=[
                OptionGroupResponse.model_validate(entry)
                for entry in read_groups(product.variants)
            ],
        )


class CatalogResponse(_ApiModel):
    release_id: str
    categories: list[CategoryResponse]
    products: list[ProductResponse]


class PriceRowResponse(_ApiModel):
    product_id: str
    product_name: str
    product_status: str
    variant_id: str
    variant_name: str
    price: str | None = Field(description="Null when the restaurant does not sell it.")
    available: bool


class RestaurantPricesResponse(_ApiModel):
    restaurant_id: str
    restaurant_name: str
    release_id: str
    items: list[PriceRowResponse]

    @classmethod
    def build(
        cls,
        restaurant: Restaurant,
        release_id: str,
        products: list[Product],
        prices: list[Price],
    ) -> RestaurantPricesResponse:
        by_variant = {price.variant_id: price for price in prices}
        items = []
        for product in products:
            for variant in product.variants:
                price = by_variant.get(variant["variantId"])
                items.append(
                    PriceRowResponse(
                        product_id=product.product_id,
                        product_name=product.name,
                        product_status=product.status,
                        variant_id=variant["variantId"],
                        variant_name=variant["name"],
                        price=f"{price.amount:.2f}" if price else None,
                        available=price.available if price else False,
                    )
                )
        return cls(
            restaurant_id=restaurant.id,
            restaurant_name=restaurant.name,
            release_id=release_id,
            items=items,
        )


class RestaurantResponse(_ApiModel):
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
    pickup: bool
    delivery: bool
    has_menu: bool
    updated_at: str

    @classmethod
    def from_restaurant(cls, restaurant: Restaurant) -> RestaurantResponse:
        return cls(
            id=restaurant.id,
            name=restaurant.name,
            status=restaurant.status,
            address_line=restaurant.address_line,
            city=restaurant.city,
            state=restaurant.state,
            postal_code=restaurant.postal_code,
            country=restaurant.country,
            timezone=restaurant.timezone,
            latitude=restaurant.latitude,
            longitude=restaurant.longitude,
            hours_text=restaurant.hours_text,
            pickup="pickup" in restaurant.service_modes,
            delivery="delivery" in restaurant.service_modes,
            has_menu=restaurant.active_release_id is not None,
            updated_at=restaurant.updated_at,
        )


class RestaurantListResponse(_ApiModel):
    items: list[RestaurantResponse]


# --- Requests ----------------------------------------------------------------


class NewVariantInput(_ApiModel):
    name: VariantName
    price: PriceText
    available: bool = True

    @property
    def amount(self) -> Decimal:
        return _amount(self.price)

    @model_validator(mode="after")
    def _check_price(self) -> NewVariantInput:
        _amount(self.price)
        return self


class ProductCreateRequest(_ApiModel):
    release_id: str = Field(min_length=1, max_length=128)
    product_id: CatalogId | None = Field(
        default=None, description="Made from the name when empty."
    )
    name: Name
    description: Description = ""
    category_name: CategoryName
    variants: list[NewVariantInput] = Field(min_length=1, max_length=MAX_VARIANTS)
    restaurant_ids: list[str] | None = Field(
        default=None,
        max_length=MAX_RESTAURANTS,
        description="Where to sell it. Empty means every restaurant on the menu.",
    )


class VariantEditInput(_ApiModel):
    variant_id: str | None = Field(
        default=None, description="Empty adds a new variant, which needs a price."
    )
    name: VariantName
    price: PriceText | None = None
    available: bool = True

    @model_validator(mode="after")
    def _check_price(self) -> VariantEditInput:
        if self.variant_id is None and self.price is None:
            raise ValueError("A new variant needs a price.")
        if self.price is not None:
            _amount(self.price)
        return self

    @property
    def amount(self) -> Decimal:
        assert self.price is not None
        return _amount(self.price)


class ProductUpdateRequest(_ApiModel):
    release_id: str = Field(min_length=1, max_length=128)
    updated_at: str = Field(min_length=1, max_length=64)
    name: Name
    description: Description = ""
    category_name: CategoryName
    display_order: int | None = Field(default=None, ge=0, le=100_000)
    variants: list[VariantEditInput] = Field(min_length=1, max_length=MAX_VARIANTS)


class ProductStatusRequest(_ApiModel):
    release_id: str = Field(min_length=1, max_length=128)
    updated_at: str = Field(min_length=1, max_length=64)
    status: Literal["active", "hidden"]


class OptionInput(_ApiModel):
    option_id: str | None = Field(
        default=None, max_length=160, description="Empty adds a new choice."
    )
    name: OptionName
    price_adjustment: PriceText | None = Field(
        default=None, description="Extra price such as 1.00; empty for none."
    )
    default_selected: bool = False


class OptionGroupInput(_ApiModel):
    group_id: str | None = Field(
        default=None, max_length=160, description="Empty adds a new group."
    )
    title: GroupTitle
    min_select: int = Field(ge=0, le=MAX_OPTIONS_PER_GROUP)
    max_select: int = Field(ge=1, le=MAX_OPTIONS_PER_GROUP)
    variant_ids: list[str] = Field(min_length=1, max_length=MAX_VARIANTS)
    list_id: str | None = Field(
        default=None,
        max_length=80,
        description="A shared list to take the choices from; `options` is then ignored.",
    )
    options: list[OptionInput] = Field(default_factory=list, max_length=MAX_OPTIONS_PER_GROUP)

    def to_edit(self) -> GroupEdit:
        return GroupEdit(
            group_id=self.group_id,
            title=self.title,
            min_select=self.min_select,
            max_select=self.max_select,
            variant_ids=self.variant_ids,
            list_id=self.list_id,
            options=[
                OptionEdit(
                    option_id=option.option_id,
                    name=option.name,
                    price_adjustment=(
                        Decimal(option.price_adjustment)
                        if option.price_adjustment is not None
                        else None
                    ),
                    default_selected=option.default_selected,
                )
                for option in self.options
            ],
        )


class ProductOptionsRequest(_ApiModel):
    release_id: str = Field(min_length=1, max_length=128)
    updated_at: str = Field(min_length=1, max_length=64)
    groups: list[OptionGroupInput] = Field(
        max_length=MAX_GROUPS,
        description="Every option group of the product, in display order. Replaces them all.",
    )


class PriceInput(_ApiModel):
    variant_id: str = Field(min_length=1, max_length=160)
    price: PriceText
    available: bool = True

    @model_validator(mode="after")
    def _check_price(self) -> PriceInput:
        _amount(self.price)
        return self


class PricesUpdateRequest(_ApiModel):
    release_id: str = Field(min_length=1, max_length=128)
    apply_to_all_restaurants: bool = False
    prices: list[PriceInput] = Field(min_length=1, max_length=MAX_PRICE_ROWS)


class RestaurantInput(_ApiModel):
    name: Name
    address_line: Address
    city: City
    state: Region
    postal_code: PostalCode
    country: Region = "US"
    timezone: str = DEFAULT_TIMEZONE
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    hours_text: HoursText = ""
    status: Literal["open", "closed"] = "open"
    pickup: bool = True
    delivery: bool = True

    @model_validator(mode="after")
    def _check(self) -> RestaurantInput:
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("Give both latitude and longitude, or neither.")
        if self.timezone not in available_timezones():
            raise ValueError(f"Use a time zone such as {DEFAULT_TIMEZONE}.")
        return self

    def to_fields(self) -> RestaurantFields:
        return RestaurantFields(
            name=self.name,
            status=self.status,
            address_line=self.address_line,
            city=self.city,
            state=self.state,
            postal_code=self.postal_code,
            country=self.country,
            timezone=self.timezone,
            latitude=self.latitude,
            longitude=self.longitude,
            hours_text=self.hours_text,
            service_modes=[
                mode
                for mode, enabled in (("pickup", self.pickup), ("delivery", self.delivery))
                if enabled
            ],
        )


class RestaurantCreateRequest(RestaurantInput):
    id: CatalogId | None = Field(default=None, description="Made from the name when empty.")
    copy_menu_from: str | None = Field(
        default=None,
        max_length=128,
        description="Restaurant whose menu and prices the new one starts with.",
    )


class RestaurantUpdateRequest(RestaurantInput):
    updated_at: str = Field(min_length=1, max_length=64)
