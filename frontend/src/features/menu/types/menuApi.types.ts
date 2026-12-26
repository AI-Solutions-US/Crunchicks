import type { LayerSize } from "@/src/features/food-art/arrange";
import type { DishStyle, IngredientKind } from "@/src/features/food-art/ingredientArt";

/**
 * Wire types for the Phase 1 menu API
 * (`backend/app/features/menu/schemas.py`). They mirror the camelCase JSON;
 * UI code consumes the mapped `MenuItem`/`ProductCustomization` types.
 */

/** Money is an exact decimal string plus an ISO currency code. */
export type ApiMoney = {
  amount: string;
  currency: string;
};

/** An uploaded photo (`backend/app/features/photos/models.py`). */
export type ApiMediaRef = {
  photoId: string;
  alt: string;
  files: { url: string; width: number; height: number }[];
  /** Made with AI, not photographed. */
  aiMade: boolean;
};

export type ApiMenuCategory = {
  id: string;
  name: string;
  displayOrder: number;
  parentId: string | null;
  mediaRefs: ApiMediaRef[];
};

export type ApiMenuProductSummary = {
  id: string;
  name: string;
  description: string;
  mediaRefs: ApiMediaRef[];
  categoryIds: string[];
  displayOrder: number;
  status: string;
  fromPrice: ApiMoney | null;
  variantCount: number;
  available: boolean;
};

export type ApiMenuSection = {
  category: ApiMenuCategory;
  items: ApiMenuProductSummary[];
};

export type ApiMenuResponse = {
  restaurantId: string;
  releaseId: string | null;
  version: number | null;
  currency: string;
  categories: ApiMenuCategory[];
  sections: ApiMenuSection[];
};

/** From the Food Studio (`backend/app/features/ingredients/`). */
export type ApiIngredient = {
  id: string;
  name: string;
  kind: IngredientKind;
  /** Shown while there is no approved photo. */
  drawing: string | null;
  files: ApiMediaRef["files"];
  aiMade: boolean;
};

export type ApiRecipePart = {
  /** Null when the part is what the customer chooses in `optionGroup`. */
  ingredient: ApiIngredient | null;
  /** Title of a question. */
  optionGroup: string | null;
  label: string;
  place: "stack" | "side";
  size: LayerSize;
};

export type ApiModifierOption = {
  id: string;
  name: string;
  priceAdjustment: ApiMoney | null;
  defaultSelected: boolean;
  minQuantity: number;
  maxQuantity: number;
  displayOrder: number;
  ingredient: ApiIngredient | null;
};

export type ApiModifierGroup = {
  id: string;
  slotKey: string;
  title: string;
  presentationHint: string;
  required: boolean;
  minSelect: number;
  maxSelect: number;
  displayOrder: number;
  options: ApiModifierOption[];
};

export type ApiRecommendation = {
  productId: string;
  variantId: string | null;
  displayOrder: number;
};

export type ApiProductVariant = {
  id: string;
  name: string;
  status: string;
  price: ApiMoney | null;
  available: boolean;
  fulfillmentModes: string[];
  modifierGroups: ApiModifierGroup[];
  recommendations: ApiRecommendation[];
};

export type ApiProductDetailResponse = {
  restaurantId: string;
  releaseId: string;
  currency: string;
  product: ApiMenuProductSummary;
  variants: ApiProductVariant[];
  /** How the dish comes apart; null keeps the built-in drawing. */
  recipeStyle: DishStyle | null;
  /** From the bottom to the top. */
  recipe: ApiRecipePart[];
};
