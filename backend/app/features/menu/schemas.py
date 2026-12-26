from __future__ import annotations

from decimal import Decimal
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_serializer


class ApiModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True)


class Money(ApiModel):
    amount: Decimal
    currency: str

    @field_serializer("amount")
    def _serialize_amount(self, value: Decimal) -> str:
        return format(value.quantize(Decimal("0.01")), "f")


class MenuCategory(ApiModel):
    id: str
    name: str
    display_order: int = Field(serialization_alias="displayOrder")
    parent_id: str | None = Field(default=None, serialization_alias="parentId")
    media_refs: list[Any] = Field(default_factory=list, serialization_alias="mediaRefs")


class MenuProductSummary(ApiModel):
    id: str
    name: str
    description: str
    media_refs: list[Any] = Field(serialization_alias="mediaRefs")
    category_ids: list[str] = Field(serialization_alias="categoryIds")
    display_order: int = Field(serialization_alias="displayOrder")
    status: str
    from_price: Money | None = Field(default=None, serialization_alias="fromPrice")
    variant_count: int = Field(serialization_alias="variantCount")
    available: bool


class MenuSection(ApiModel):
    category: MenuCategory
    items: list[MenuProductSummary]


class MenuResponse(ApiModel):
    restaurant_id: str = Field(serialization_alias="restaurantId")
    release_id: str | None = Field(default=None, serialization_alias="releaseId")
    version: int | None = None
    currency: str = "USD"
    categories: list[MenuCategory]
    sections: list[MenuSection]


class Ingredient(ApiModel):
    """What a choice or a part of a product looks like."""

    id: str
    name: str
    kind: str
    drawing: str | None = Field(description="Shown while there is no approved photo.")
    files: list[Any] = Field(description="The approved photo, smallest first; may be empty.")
    ai_made: bool = Field(
        serialization_alias="aiMade", description="The photo was made with AI, not photographed."
    )


class RecipePart(ApiModel):
    ingredient: Ingredient | None
    option_group: str | None = Field(
        serialization_alias="optionGroup",
        description="Title of a question; what is chosen there is the part.",
    )
    label: str
    place: str
    size: str


class ModifierOption(ApiModel):
    id: str
    name: str
    price_adjustment: Money | None = Field(
        default=None,
        serialization_alias="priceAdjustment",
    )
    default_selected: bool = Field(serialization_alias="defaultSelected")
    min_quantity: int = Field(serialization_alias="minQuantity")
    max_quantity: int = Field(serialization_alias="maxQuantity")
    display_order: int = Field(serialization_alias="displayOrder")
    ingredient: Ingredient | None = Field(
        default=None, description="The ingredient staff linked to this choice."
    )


class ModifierGroup(ApiModel):
    id: str
    slot_key: str = Field(serialization_alias="slotKey")
    title: str
    presentation_hint: str = Field(serialization_alias="presentationHint")
    required: bool
    min_select: int = Field(serialization_alias="minSelect")
    max_select: int = Field(serialization_alias="maxSelect")
    display_order: int = Field(serialization_alias="displayOrder")
    options: list[ModifierOption]


class Recommendation(ApiModel):
    product_id: str = Field(serialization_alias="productId")
    variant_id: str | None = Field(default=None, serialization_alias="variantId")
    display_order: int = Field(serialization_alias="displayOrder")


class ProductVariant(ApiModel):
    id: str
    name: str
    status: str
    price: Money | None = None
    available: bool
    fulfillment_modes: list[str] = Field(serialization_alias="fulfillmentModes")
    modifier_groups: list[ModifierGroup] = Field(serialization_alias="modifierGroups")
    recommendations: list[Recommendation]


class SelectionInput(ApiModel):
    group_id: str = Field(alias="groupId", min_length=1, max_length=120)
    option_id: str = Field(alias="optionId", min_length=1, max_length=120)
    quantity: int = Field(default=1, ge=1, le=99)


class ConfigurationCheckRequest(ApiModel):
    variant_id: str = Field(alias="variantId", min_length=1, max_length=160)
    fulfillment_mode: Literal["pickup", "delivery"] | None = Field(
        default=None,
        alias="fulfillmentMode",
    )
    selections: list[SelectionInput] = Field(default_factory=list, max_length=100)


class ConfigurationIssue(ApiModel):
    code: str
    message: str
    group_id: str | None = Field(default=None, serialization_alias="groupId")
    option_id: str | None = Field(default=None, serialization_alias="optionId")


class ConfigurationCheckResponse(ApiModel):
    restaurant_id: str = Field(serialization_alias="restaurantId")
    release_id: str = Field(serialization_alias="releaseId")
    product_id: str = Field(serialization_alias="productId")
    variant_id: str = Field(serialization_alias="variantId")
    valid: bool
    issues: list[ConfigurationIssue]


class ProductDetailResponse(ApiModel):
    restaurant_id: str = Field(serialization_alias="restaurantId")
    release_id: str = Field(serialization_alias="releaseId")
    currency: str
    product: MenuProductSummary
    variants: list[ProductVariant]
    recipe_style: str | None = Field(
        default=None,
        serialization_alias="recipeStyle",
        description="How the dish comes apart; null keeps the built-in drawing.",
    )
    recipe: list[RecipePart] = Field(
        default_factory=list, description="What is in the product, from the bottom to the top."
    )
