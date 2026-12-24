/** Works out what the Food Studio still needs. No requests are made here. */

import { kindOf } from "@/src/features/food-art/composeDish";
import { dishFor } from "@/src/features/food-art/dishFor";
import { dishes, type Dish } from "@/src/features/food-art/dishes";
import { partDrawings, partsOf } from "@/src/features/food-art/ingredientArt";
import type { CatalogProduct } from "./types/catalogAdmin.types";
import type { FoodStudio, Ingredient, IngredientPhoto, RecipePart, StudioSetup } from "./types/foodStudio.types";

/** Labels of parts the customer chooses, which are not fixed ingredients. */
const CHOSEN = new Set(["Your sauce", "Your protein", "Drink", "Small side", "Large side", "Sauces", "Wings or tenders"]);

/** The same rule as `option_key` in the backend. */
export function optionKey(name: string): string {
  return name.trim().split(/\s+/).join(" ").toLowerCase();
}

export function photoOf(ingredient: Ingredient, state: IngredientPhoto["state"]): IngredientPhoto | undefined {
  return ingredient.photos.find((photo) => photo.state === state);
}

/** Every choice on the menu once, with the group it is asked in. */
export function menuChoices(products: CatalogProduct[]): { name: string; heading: string }[] {
  const choices = new Map<string, { name: string; heading: string }>();
  for (const { groups } of products) {
    for (const group of groups) {
      for (const { name } of group.options) {
        if (!choices.has(optionKey(name))) choices.set(optionKey(name), { name, heading: group.title });
      }
    }
  }
  return [...choices.values()].sort((left, right) => left.name.localeCompare(right.name));
}

export type ProductNeeds = {
  /** Different ingredients in the product and its choices. */
  total: number;
  withoutPhoto: Ingredient[];
  /** Choices no ingredient is linked to. */
  unlinked: string[];
  hasRecipe: boolean;
};

export function productNeeds(product: CatalogProduct, studio: FoodStudio): ProductNeeds {
  const byId = new Map(studio.ingredients.map((ingredient) => [ingredient.id, ingredient]));
  const linked = new Map(studio.links.map((link) => [optionKey(link.optionName), link.ingredientId]));
  const recipe = studio.recipes.find((item) => item.productId === product.productId);
  const ids = new Set(recipe?.parts.flatMap((part) => part.ingredientId ?? []));
  const unlinked: string[] = [];
  for (const { name } of menuChoices([product])) {
    const id = linked.get(optionKey(name));
    if (id) ids.add(id);
    else unlinked.push(name);
  }
  const used = [...ids].flatMap((id) => byId.get(id) ?? []);
  return {
    total: used.length,
    withoutPhoto: used.filter((ingredient) => !photoOf(ingredient, "approved")),
    unlinked,
    hasRecipe: Boolean(recipe?.parts.length),
  };
}

/** Products and choices that use an ingredient. */
export function usesOf(ingredientId: string, studio: FoodStudio, products: CatalogProduct[]) {
  const links = studio.links.filter((link) => link.ingredientId === ingredientId).map((link) => link.optionName);
  const keys = new Set(links.map(optionKey));
  const inRecipe = new Set(
    studio.recipes
      .filter((recipe) => recipe.parts.some((part) => part.ingredientId === ingredientId))
      .map((recipe) => recipe.productId),
  );
  return {
    choices: links,
    products: products.filter(
      (product) =>
        inRecipe.has(product.productId) ||
        product.groups.some((group) => group.options.some((option) => keys.has(optionKey(option.name)))),
    ),
  };
}

function slug(name: string): string {
  return (
    name
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "ingredient"
  );
}

/** "3 Pc Whole Wings" is made of whole wings, "Classic (Garlic Sauce)" of garlic sauce. */
function ingredientName(choice: string): string {
  const name = /\(([^)]+)\)/.exec(choice)?.[1] ?? choice;
  return name.replace(/^\d+\s*(?:pcs?\b\.?)?\s*/i, "").trim() || choice;
}

/** The fixed ingredients in a product's drawing, from the bottom to the top. */
function drawnParts(art: string): { drawing: string; label: string; place: RecipePart["place"] }[] {
  const { parts }: Dish = dishes[art as keyof typeof dishes];
  const food = parts.filter((part) => part.part in partDrawings && !part.slot);
  const named = food.filter((part) => part.label && !CHOSEN.has(part.label));
  // A dish of one ingredient has no labels; neither has the top of a bun.
  const shown = food.filter((part) => named.includes(part) || part.part === "bun-top" || (parts.length === 1 && !part.label));
  return shown
    .filter((part, index) => shown.findIndex((other) => other.part === part.part) === index)
    .map(({ part, label = "" }) => ({ drawing: part, label, place: part.startsWith("sauce-") ? "side" : "stack" }));
}

/**
 * What is missing from the library, taken from the drawings customers see now,
 * so that adding it changes nothing on the site.
 */
export function studioSetup(products: CatalogProduct[], studio: FoodStudio): StudioSetup {
  const known: StudioSetup["ingredients"] = studio.ingredients.map(({ id, name, kind, drawing }) => ({ id, name, kind, drawing }));
  const added: StudioSetup["ingredients"] = [];

  /** The first ingredient with one of these names that looks like `drawing`; otherwise a new one. */
  function use(names: string[], drawing: string, kind: Ingredient["kind"]): string {
    const named = (wanted: string) => known.find((item) => item.name.toLowerCase() === wanted.toLowerCase());
    const alike = (item: { drawing: string | null } | undefined) =>
      item?.drawing && (item.drawing === drawing || partsOf(item.drawing).some((part) => partsOf(drawing).includes(part)));
    const same = names.map(named).find(alike);
    if (same) return same.id;
    let free = names.find((name) => !named(name)) ?? names[0];
    for (let copy = 2; named(free); copy++) free = `${names[0]} ${copy}`;
    let id = slug(free);
    for (let copy = 2; known.some((item) => item.id === id); copy++) id = `${slug(free)}-${copy}`;
    const ingredient = { id, name: free, kind, drawing };
    known.push(ingredient);
    added.push(ingredient);
    return id;
  }

  const linked = new Set(studio.links.map((link) => optionKey(link.optionName)));
  const links = menuChoices(products).flatMap(({ name, heading }) => {
    const art = dishFor(name);
    const kind = art && kindOf({ id: "", label: name, art }, heading);
    if (linked.has(optionKey(name)) || !art || !kind) return [];
    return [{ optionName: name, ingredientId: use([ingredientName(name), name], art, kind) }];
  });

  const withRecipe = new Set(studio.recipes.map((recipe) => recipe.productId));
  const recipes = products.flatMap(({ productId, name }) => {
    const art = dishFor(name);
    if (!art || withRecipe.has(productId)) return [];
    const parts = drawnParts(art).map(({ drawing, label, place }): RecipePart => {
      const { name: partName, kind } = partDrawings[drawing];
      // A sauce in the drawing is one of the sauces on the menu: "Cocktail sauce" is "Cocktail".
      const names = kind === "sauce" && label ? [label, label.replace(/ sauce$/i, "")] : [partName];
      return { ingredientId: use(names, drawing, kind), optionGroup: null, label, place, size: "normal" };
    });
    return parts.length > 0 ? [{ productId, parts }] : [];
  });

  return { ingredients: added, recipes, links };
}
