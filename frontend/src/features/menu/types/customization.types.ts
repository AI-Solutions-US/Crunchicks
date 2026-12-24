import type { Arrangement, IngredientKind, RecipeArt } from "@/src/features/food-art/ingredientArt";
import type { Photo } from "@/src/lib/photo";
import type { MenuItem } from "./menu.types";

export type CustomizationLayout = "cards" | "radio" | "horizontal-rail";

export type ProductVariant = {
  title?: string;
  price?: number;
  caloriesLabel?: string;
  additionalGroups?: ModifierGroup[];
};

export type ModifierOption = {
  id: string;
  label: string;
  description?: string;
  calories?: number;
  priceDelta?: number;
  art: string;
  photo?: Photo;
  /**
   * Nothing shows this choice, such as "No ice": only its name appears. `art`
   * is then a stand-in that says what it belongs to, never a picture of it.
   */
  plain?: true;
  /** `art` is a stand-in, so without the photo there is no picture of it. */
  drawn?: false;
  /** Set when staff linked an ingredient; its photo is a cut-out. */
  kind?: IngredientKind;
  variant?: ProductVariant;
};

export type ModifierGroup = {
  id: string;
  heading: string;
  helperText?: string;
  required: boolean;
  min: number;
  max: number;
  layout: CustomizationLayout;
  options: ModifierOption[];
};

export type RecommendedAddOn = ModifierOption & {
  id: string;
};

export type ProductCustomization = {
  product: MenuItem;
  /** API mode: the only variant, when there is no variant to choose. */
  variantId?: string;
  /** Empty when nutrition data is unavailable (API mode). */
  caloriesLabel: string;
  groups: ModifierGroup[];
  /** What staff say is in the product, for its picture. */
  recipe?: RecipeArt[];
  /** How staff arranged it; without this the built-in drawing is used. */
  arrangement?: Arrangement;
  recommendedAddOns: RecommendedAddOn[];
  /** Initial selections for a new (not edited) item, e.g. API defaults. */
  defaultSelections?: Record<string, string[]>;
  /**
   * When true, selected option `priceDelta` values are added to the unit
   * price shown and stored in the local bag. Mock fixtures leave this unset
   * and keep their existing base-price-only display.
   */
  applyOptionPriceDeltas?: boolean;
};

export type CustomizationDraft = {
  quantity: number;
  selections: Record<string, string[]>;
  addOns: Record<string, number>;
};

export type CustomizationMode = "add" | "edit";
