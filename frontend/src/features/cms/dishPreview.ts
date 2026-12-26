/** What the "What's inside" editor shows and warns about. No requests are made here. */

import { canOpen, type LiveDish, type LiveDishInput } from "@/src/features/food-art/composeDish";
import { DEFAULT_DISH, dishFor } from "@/src/features/food-art/dishFor";
import type { DishStyle } from "@/src/features/food-art/ingredientArt";
import { mapApiModifierGroups, mapDish } from "@/src/features/menu/services/menuApiMappers";
import type { ModifierOption } from "@/src/features/menu/types/customization.types";
import type { ApiIngredient } from "@/src/features/menu/types/menuApi.types";
import { optionKey, photoOf } from "./foodStudio";
import { linksOf } from "./optionPictures";
import type { CatalogOptionGroup, CatalogProduct } from "./types/catalogAdmin.types";
import type { FoodStudio, Ingredient, RecipePart } from "./types/foodStudio.types";

/** An ingredient the way customers get it: only with an approved photo. */
function asServed({ id, name, kind, drawing, photos }: Ingredient): ApiIngredient {
  const photo = photos.find((item) => item.state === "approved");
  return { id, name, kind, drawing, files: photo?.files ?? [], aiMade: photo?.aiMade ?? false };
}

/** What the first size asks, and any other question that is a layer. */
function askedGroups(product: CatalogProduct, parts: RecipePart[]): CatalogOptionGroup[] {
  const [first] = product.variants;
  const layers = new Set(parts.flatMap(({ optionGroup }) => (optionGroup ? [optionKey(optionGroup)] : [])));
  const seen = new Set<string>();
  return product.groups.filter(({ title, variantIds }) => {
    const key = optionKey(title);
    if (seen.has(key) || !(layers.has(key) || !first || variantIds.includes(first.variantId))) return false;
    seen.add(key);
    return true;
  });
}

/** The first answer with a picture. */
function example(options: ModifierOption[]): ModifierOption | undefined {
  return options.find((option) => option.photo) ?? options.find((option) => !option.plain) ?? options[0];
}

/** The product window's picture, with an answer chosen for each question. */
export function previewInput(
  product: CatalogProduct,
  style: DishStyle | null,
  parts: RecipePart[],
  studio: FoodStudio,
): LiveDishInput {
  const art = dishFor(product.name) ?? DEFAULT_DISH;
  const byId = new Map(studio.ingredients.map((ingredient) => [ingredient.id, asServed(ingredient)]));
  const links = linksOf(studio.links);
  const groups = mapApiModifierGroups(
    askedGroups(product, parts).map((group, displayOrder) => ({
      id: group.groupId,
      slotKey: group.groupId,
      title: group.title,
      presentationHint: "cards",
      required: group.minSelect > 0,
      minSelect: group.minSelect,
      maxSelect: group.maxSelect,
      displayOrder,
      options: group.options.map((option, order) => ({
        id: option.optionId,
        name: option.name,
        priceAdjustment: null,
        defaultSelected: option.defaultSelected,
        minQuantity: 0,
        maxQuantity: 1,
        displayOrder: order,
        ingredient: byId.get(links.get(optionKey(option.name)) ?? "") ?? null,
      })),
    })),
    art,
  );
  const recipe = parts.map(({ ingredientId, ...part }) => ({
    ...part,
    ingredient: ingredientId === null ? null : (byId.get(ingredientId) ?? { id: ingredientId, name: "", kind: "other" as const, drawing: null, files: [], aiMade: false }),
  }));

  return {
    art,
    name: product.name,
    description: product.description,
    needsVariant: product.variants.length > 1,
    // Like the product window, which does not ask about a single size.
    variantName: product.variants.length > 1 ? product.variants[0].name : undefined,
    groups,
    selections: Object.fromEntries(groups.map((group) => [group.id, [example(group.options)?.id ?? ""]])),
    ...mapDish({ recipeStyle: style, recipe }),
  };
}

/** Whether customers cannot open a dish that the preview shows apart, or that staff arranged to open. */
export function staysClosed(dish: LiveDish, style: DishStyle | null, productHasPhoto: boolean): boolean {
  const meantToOpen = style === null ? dish.comesApart : style !== "none";
  return meantToOpen && !canOpen(dish, productHasPhoto);
}

/** `index` counts from the bottom, like `parts`. */
export type LayerProblem = { index: number; text: string };

/**
 * Why customers cannot open the dish, by the rules of `composeDish`: it is shown
 * all in photos or all in drawings, and a product with a photo only in photos. A
 * question that is gone does not close the dish; its layer is just missing.
 */
export function layerProblems(
  parts: RecipePart[],
  studio: FoodStudio,
  product: CatalogProduct,
  productHasPhoto: boolean,
): LayerProblem[] {
  const byId = new Map(studio.ingredients.map((ingredient) => [ingredient.id, ingredient]));
  const titles = new Set(product.groups.map((group) => optionKey(group.title)));
  const layers = parts.map(({ ingredientId }) => {
    const ingredient = ingredientId === null ? undefined : byId.get(ingredientId);
    return { ingredient, photo: Boolean(ingredient && photoOf(ingredient, "approved")), drawing: Boolean(ingredient?.drawing) };
  });
  const inPhotos = productHasPhoto || layers.some(({ photo, drawing }) => photo && !drawing);

  return parts.flatMap(({ optionGroup }, index): LayerProblem[] => {
    if (optionGroup !== null) {
      return titles.has(optionKey(optionGroup)) ? [] : [{ index, text: `The question "${optionGroup}" no longer exists` }];
    }
    const { ingredient, photo, drawing } = layers[index];
    if (!ingredient) return [{ index, text: "This ingredient no longer exists" }];
    return photo || (drawing && !inPhotos) ? [] : [{ index, text: `${ingredient.name} needs a photo` }];
  });
}
