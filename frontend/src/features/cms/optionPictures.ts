/** Which picture each choice of a product gets. No requests are made here. */

import { optionKey, photoOf, usesOf } from "./foodStudio";
import type { CatalogProduct } from "./types/catalogAdmin.types";
import type { FoodStudio, Ingredient, OptionLink } from "./types/foodStudio.types";

/** A picture chosen in the form; a null ingredient means "no picture". */
export type Pick = {
  /** `optionKey` of the name the choice had at that moment. */
  forKey: string;
  ingredientId: string | null;
};

export type PictureRow = {
  name: string;
  /** The name when the page was loaded; null for a new choice. */
  savedName: string | null;
  pick: Pick | null;
};

/** Ingredient IDs by `optionKey`. */
export type Links = ReadonlyMap<string, string>;

export function linksOf(links: OptionLink[]): Links {
  return new Map(links.map((link) => [optionKey(link.optionName), link.ingredientId]));
}

/**
 * The ingredient a choice shows. A name that already has a picture keeps it,
 * because other products use it too; otherwise a renamed choice takes its
 * picture along.
 */
export function pictureOf({ name, savedName, pick }: PictureRow, links: Links): string | null {
  const key = optionKey(name);
  if (pick?.forKey === key) return pick.ingredientId;
  const known = links.get(key);
  if (known) return known;
  if (pick) return pick.ingredientId;
  return (savedName && links.get(optionKey(savedName))) || null;
}

/** What to save. A name counts for every product, so each name is saved once. */
export function linkChanges(rows: PictureRow[], links: Links): { optionName: string; ingredientId: string | null }[] {
  const byKey = new Map<string, PictureRow>();
  for (const row of rows) {
    const key = optionKey(row.name);
    if (key && (!byKey.has(key) || row.pick?.forKey === key)) byKey.set(key, row);
  }
  return [...byKey].flatMap(([key, row]) => {
    const ingredientId = pictureOf(row, links);
    return ingredientId === (links.get(key) ?? null) ? [] : [{ optionName: row.name.trim(), ingredientId }];
  });
}

export function productsOffering(name: string, products: CatalogProduct[]): number {
  const key = optionKey(name);
  return products.filter((product) =>
    product.groups.some((group) => group.options.some((option) => optionKey(option.name) === key)),
  ).length;
}

/** Where a new picture for a choice goes, and whether customers already see that ingredient. */
export function uploadTarget(
  name: string,
  studio: FoodStudio,
  products: CatalogProduct[],
): { ingredient: Ingredient | null; needsApproval: boolean; usedIn: number } {
  const ingredient = studio.ingredients.find((item) => optionKey(item.name) === optionKey(name)) ?? null;
  if (!ingredient) return { ingredient, needsApproval: false, usedIn: 0 };
  const uses = usesOf(ingredient.id, studio, products);
  const usedIn = uses.products.length;
  return {
    ingredient,
    needsApproval: Boolean(photoOf(ingredient, "approved")) || usedIn > 0 || uses.choices.length > 0,
    usedIn,
  };
}

/**
 * Pictures that are not saved yet, by `optionKey`. Options and pictures are
 * saved one after the other; if only the pictures fail, these are kept so that
 * saving again finishes the job. Found by name, because the server may return
 * the choices in another order.
 */
export function unsavedPicks(changes: ReturnType<typeof linkChanges>): ReadonlyMap<string, Pick> {
  return new Map(
    changes.map(({ optionName, ingredientId }) => {
      const forKey = optionKey(optionName);
      return [forKey, { forKey, ingredientId }];
    }),
  );
}
