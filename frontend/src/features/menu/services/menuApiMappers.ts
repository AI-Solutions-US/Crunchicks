import { choiceDrawing, DEFAULT_DISH, dishFor } from "@/src/features/food-art/dishFor";
import type { Arrangement, DishLayer, RecipeArt } from "@/src/features/food-art/ingredientArt";
import type { Photo } from "@/src/lib/photo";
import type {
  CustomizationLayout,
  ModifierGroup,
  ModifierOption,
  ProductCustomization,
} from "../types/customization.types";
import type {
  ApiIngredient,
  ApiMediaRef,
  ApiMenuCategory,
  ApiMenuProductSummary,
  ApiMenuResponse,
  ApiModifierGroup,
  ApiModifierOption,
  ApiMoney,
  ApiProductDetailResponse,
  ApiProductVariant,
  ApiRecipePart,
} from "../types/menuApi.types";
import type { MenuCategory, MenuItem, MenuSection } from "../types/menu.types";

/**
 * The illustration, chosen by name. It is shown until staff upload a photo,
 * and in the exploded view.
 */
function artFor(name: string, fallback: string = DEFAULT_DISH): string {
  return dishFor(name) ?? fallback;
}

/** One photo per product or category; `undefined` shows the illustration. */
function photoFrom(refs: ApiMediaRef[] | undefined): Photo | undefined {
  const ref = refs?.[0];
  return ref && ref.files.length > 0 ? { alt: ref.alt, files: ref.files, aiMade: ref.aiMade } : undefined;
}

/** The approved photo of an ingredient. Its name is always beside it. */
function ingredientPhoto(ingredient: ApiIngredient): Photo | undefined {
  return ingredient.files.length > 0 ? { alt: "", files: ingredient.files, aiMade: ingredient.aiMade } : undefined;
}

type RecipeParts = Pick<ApiProductDetailResponse, "recipe" | "recipeStyle">;

/** A part without a drawing has no place in the built-in picture. */
function mapRecipe(parts: ApiRecipePart[]): RecipeArt[] {
  return parts.flatMap(({ ingredient, label }) =>
    ingredient?.drawing
      ? [{ drawing: ingredient.drawing, label: label || ingredient.name, photo: ingredientPhoto(ingredient) }]
      : [],
  );
}

function mapArrangement({ recipeStyle, recipe }: RecipeParts): Arrangement | undefined {
  if (!recipeStyle) return undefined;
  const layers = recipe.flatMap(({ ingredient, optionGroup, label, place, size }): DishLayer[] => {
    if (ingredient) {
      const photo = ingredientPhoto(ingredient);
      return [{ label: label || ingredient.name, place, size, drawing: ingredient.drawing, photo }];
    }
    return optionGroup ? [{ label, place, size, optionGroup }] : [];
  });
  return { style: recipeStyle, layers };
}

/** What is inside a product; also previewed in the CMS. */
export function mapDish({ recipe = [], recipeStyle }: RecipeParts): Pick<ProductCustomization, "recipe" | "arrangement"> {
  return { recipe: mapRecipe(recipe), arrangement: mapArrangement({ recipe, recipeStyle }) };
}

/** Group ID the customization hook treats as the variant selector. */
export const VARIANT_GROUP_ID = "meal";

export type RestaurantMenu = {
  restaurantId: string;
  /** `null` when the restaurant has no published catalog release. */
  releaseId: string | null;
  categories: MenuCategory[];
  sections: MenuSection[];
};

/**
 * Converts a decimal money string to a display number. Values are only used
 * for display and local demo totals; the backend is authoritative for price.
 */
export function moneyToDisplayNumber(money: ApiMoney | null | undefined): number | null {
  if (!money) return null;
  const value = Number(money.amount);
  return Number.isFinite(value) ? value : null;
}

function formatMoney(money: ApiMoney): string {
  const value = moneyToDisplayNumber(money);
  if (value === null) return money.amount;
  return money.currency === "USD" ? `$${value.toFixed(2)}` : `${value.toFixed(2)} ${money.currency}`;
}

export function menuSectionHref(categoryId: string): string {
  return `/menu/section/${encodeURIComponent(categoryId)}`;
}

/** A category without its own photo is shown with its first product. */
export function mapApiCategory(
  category: ApiMenuCategory,
  firstProduct?: ApiMenuProductSummary,
): MenuCategory {
  return {
    id: category.id,
    name: category.name,
    href: menuSectionHref(category.id),
    art: artFor(firstProduct?.name ?? category.name),
    photo: photoFrom(category.mediaRefs) ?? photoFrom(firstProduct?.mediaRefs),
  };
}

export function mapApiProductSummary(
  product: ApiMenuProductSummary,
  categoryId?: string,
): MenuItem {
  const price = moneyToDisplayNumber(product.fromPrice);

  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price: price ?? 0,
    categoryId: categoryId ?? product.categoryIds[0] ?? "",
    art: artFor(product.name),
    photo: photoFrom(product.mediaRefs),
    available: product.available && product.status === "active" && price !== null,
    ...(product.variantCount > 1 ? { priceIsFrom: true } : {}),
  };
}

export function mapApiMenu(menu: ApiMenuResponse): RestaurantMenu {
  const sections = menu.sections.map((section) => ({
    category: mapApiCategory(section.category, section.items[0]),
    items: section.items.map((item) =>
      mapApiProductSummary(item, section.category.id),
    ),
  }));

  return {
    restaurantId: menu.restaurantId,
    releaseId: menu.releaseId,
    // Only categories that have a section are linked, so every category card
    // resolves to a rendered section.
    categories: sections.map((section) => section.category),
    sections,
  };
}

function mapLayout(presentationHint: string): CustomizationLayout {
  return presentationHint === "radio" ? "radio" : "cards";
}

/** The line under a group's title in the product picker; also previewed in the CMS. */
export function groupHelperText(
  group: Pick<ApiModifierGroup, "required" | "minSelect" | "maxSelect">,
): string | undefined {
  if (!group.required) {
    return group.maxSelect > 1 ? `Optional · choose up to ${group.maxSelect}` : "Optional";
  }
  if (group.maxSelect > 1) {
    return group.minSelect === group.maxSelect
      ? `Choose ${group.maxSelect}`
      : `Choose ${group.minSelect} to ${group.maxSelect}`;
  }
  return undefined;
}

function mapApiOption(option: ApiModifierOption, productArt?: string): ModifierOption {
  const priceDelta = moneyToDisplayNumber(option.priceAdjustment);
  const { ingredient } = option;
  const photo = ingredient ? ingredientPhoto(ingredient) : undefined;
  const drawn = Boolean(ingredient?.drawing || choiceDrawing(option.name));

  return {
    id: option.id,
    label: option.name,
    art: ingredient?.drawing ?? artFor(option.name, productArt),
    // Without a picture of its own, its place is still chosen by its name.
    ...(ingredient && (photo || ingredient.drawing) ? { kind: ingredient.kind, photo } : {}),
    ...(drawn ? {} : { drawn: false as const }),
    ...(drawn || photo ? {} : { plain: true as const }),
    ...(priceDelta ? { priceDelta } : {}),
  };
}

function byDisplayOrder<T extends { displayOrder: number }>(items: T[]): T[] {
  return [...items].sort((left, right) => left.displayOrder - right.displayOrder);
}

export function mapApiModifierGroups(
  groups: ApiModifierGroup[],
  productArt?: string,
): ModifierGroup[] {
  return byDisplayOrder(groups).map((group) => ({
    id: group.id,
    heading: group.title,
    helperText: groupHelperText(group),
    required: group.required,
    min: group.minSelect,
    max: Math.max(1, group.maxSelect),
    layout: mapLayout(group.presentationHint),
    options: byDisplayOrder(group.options).map((option) => mapApiOption(option, productArt)),
  }));
}

function defaultSelections(groups: ApiModifierGroup[]): Record<string, string[]> {
  const selections: Record<string, string[]> = {};
  for (const group of groups) {
    if (selections[group.id]) continue;
    const defaults = byDisplayOrder(group.options)
      .filter((option) => option.defaultSelected)
      .map((option) => option.id)
      .slice(0, Math.max(1, group.maxSelect));
    if (defaults.length > 0) selections[group.id] = defaults;
  }
  return selections;
}

function isOrderableVariant(
  variant: ApiProductVariant,
): variant is ApiProductVariant & { price: ApiMoney } {
  return (
    variant.status === "active" &&
    variant.available &&
    moneyToDisplayNumber(variant.price) !== null
  );
}

/**
 * Maps the store-scoped product detail to the existing customizer shape.
 *
 * - One orderable variant: its price and modifier groups are used directly.
 * - Several orderable variants: a required single-select variant group
 *   (`VARIANT_GROUP_ID`) is shown; each option carries that variant's price
 *   and modifier groups (`variant.additionalGroups`).
 * - No orderable variant: the product is returned as unavailable.
 *
 * Recommendations reference product IDs without a lookup contract, so
 * recommended add-ons are empty in API mode.
 */
export function mapApiProductCustomization(
  detail: ApiProductDetailResponse,
): ProductCustomization {
  const orderable = detail.variants.filter(isOrderableVariant);
  const summary = mapApiProductSummary(detail.product);
  const available = summary.available !== false && orderable.length > 0;
  const base: Omit<ProductCustomization, "product" | "groups" | "defaultSelections"> = {
    caloriesLabel: "",
    recommendedAddOns: [],
    ...mapDish(detail),
    applyOptionPriceDeltas: true,
  };

  if (!available) {
    return {
      ...base,
      product: { ...summary, available: false },
      groups: [],
    };
  }

  if (orderable.length === 1) {
    const [variant] = orderable;
    return {
      ...base,
      product: {
        ...summary,
        price: moneyToDisplayNumber(variant.price) ?? summary.price,
        available: true,
      },
      variantId: variant.id,
      groups: mapApiModifierGroups(variant.modifierGroups, summary.art),
      defaultSelections: defaultSelections(variant.modifierGroups),
    };
  }

  const variantGroup: ModifierGroup = {
    id: VARIANT_GROUP_ID,
    heading: "Choose an Option",
    required: true,
    min: 1,
    max: 1,
    layout: "cards",
    options: orderable.map((variant) => ({
      id: variant.id,
      label: variant.name,
      description: formatMoney(variant.price),
      // A combo is told apart by what it adds; sizes look like the product.
      ...(/combo/i.test(variant.name)
        ? { art: "combo" }
        : { art: summary.art, photo: summary.photo }),
      variant: {
        price: moneyToDisplayNumber(variant.price) ?? summary.price,
        additionalGroups: mapApiModifierGroups(variant.modifierGroups, summary.art),
      },
    })),
  };

  return {
    ...base,
    product: { ...summary, available: true },
    groups: [variantGroup],
    defaultSelections: defaultSelections(
      orderable.flatMap((variant) => variant.modifierGroups),
    ),
  };
}
