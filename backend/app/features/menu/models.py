from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from app.core.types import DecimalAmount, Identifier


class MoneyRecord(BaseModel):
    model_config = ConfigDict(extra="ignore")

    amount: DecimalAmount
    currency: str


class CategoryRecord(BaseModel):
    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    id: Identifier
    name: str
    display_order: int = Field(alias="displayOrder")
    parent_id: Identifier | None = Field(default=None, alias="parentId")
    media_refs: list[Any] = Field(default_factory=list, alias="mediaRefs")


class PriceAdjustmentRecord(BaseModel):
    model_config = ConfigDict(extra="ignore")

    amount: DecimalAmount
    currency: str
    type: str


class IngredientRecord(BaseModel):
    """What a choice or a part of a product looks like (Food Studio)."""

    id: str
    name: str
    kind: str
    drawing: str | None = None
    # The approved photo; drafts are never read here.
    files: list[dict[str, Any]] = Field(default_factory=list)
    ai_made: bool = False


class RecipePartRecord(BaseModel):
    """An ingredient, or what the customer chooses in the question `option_group`."""

    ingredient: IngredientRecord | None
    option_group: str | None
    label: str
    place: str
    size: str


class RecipeRecord(BaseModel):
    style: str | None
    parts: list[RecipePartRecord]


class OptionRecord(BaseModel):
    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    option_id: Identifier = Field(alias="optionId")
    name: str
    display_order: int = Field(alias="displayOrder")
    default_selected: bool = Field(default=False, alias="defaultSelected")
    min_quantity: int = Field(default=1, alias="minQuantity")
    max_quantity: int = Field(default=1, alias="maxQuantity")
    price_adjustment: PriceAdjustmentRecord | None = Field(
        default=None,
        alias="priceAdjustment",
    )


class ModifierGroupRecord(BaseModel):
    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    group_id: Identifier = Field(alias="groupId")
    slot_key: str = Field(alias="slotKey")
    title: str
    presentation_hint: str | None = Field(default=None, alias="presentationHint")
    min_select: int = Field(alias="minSelect")
    max_select: int = Field(alias="maxSelect")
    display_order: int = Field(alias="displayOrder")
    options: list[OptionRecord] = Field(default_factory=list)


class RecommendationRecord(BaseModel):
    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    product_id: Identifier = Field(alias="productId")
    variant_id: Identifier | None = Field(default=None, alias="variantId")
    display_order: int = Field(alias="displayOrder")


class VariantRecord(BaseModel):
    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    variant_id: Identifier = Field(alias="variantId")
    name: str
    sku: str | None = None
    status: str = "active"
    nutrition: dict[str, Any] = Field(default_factory=dict)
    allergens: list[str] = Field(default_factory=list)
    modifier_groups: list[ModifierGroupRecord] = Field(
        default_factory=list,
        alias="modifierGroups",
    )
    recommendations: list[RecommendationRecord] = Field(default_factory=list)


class ProductRecord(BaseModel):
    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    release_id: Identifier = Field(alias="releaseId")
    product_id: Identifier = Field(alias="productId")
    name: str
    description: str | None = ""
    media_refs: list[Any] = Field(default_factory=list, alias="mediaRefs")
    category_ids: list[Identifier] = Field(default_factory=list, alias="categoryIds")
    display_order: int = Field(default=0, alias="displayOrder")
    status: str = "active"
    variants: list[VariantRecord] = Field(default_factory=list)
    updated_at: datetime | None = Field(default=None, alias="updatedAt")


class ReleaseRecord(BaseModel):
    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    id: Identifier
    scope_id: Identifier = Field(alias="scopeId")
    version: int
    status: str
    categories: list[CategoryRecord] = Field(default_factory=list)
    created_at: datetime | None = Field(default=None, alias="createdAt")
    published_at: datetime | None = Field(default=None, alias="publishedAt")


class ActiveCatalogRecord(BaseModel):
    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    active_release_id: Identifier = Field(alias="activeReleaseId")
    updated_at: datetime | None = Field(default=None, alias="updatedAt")


class MenuEntryRecord(BaseModel):
    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    restaurant_id: Identifier = Field(alias="restaurantId")
    release_id: Identifier = Field(alias="releaseId")
    product_id: Identifier = Field(alias="productId")
    variant_id: Identifier = Field(alias="variantId")
    price: MoneyRecord
    availability: dict[str, Any] = Field(default_factory=dict)
    fulfillment_modes: list[str] = Field(
        default_factory=list,
        alias="fulfillmentModes",
    )
    effective_from: datetime | None = Field(default=None, alias="effectiveFrom")
    effective_to: datetime | None = Field(default=None, alias="effectiveTo")
    updated_at: datetime | None = Field(default=None, alias="updatedAt")
