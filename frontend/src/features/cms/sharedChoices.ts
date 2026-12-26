/** Finds choices that several products repeat, so they can become one list. No requests are made here. */

import { optionKey } from "./foodStudio";
import type { CatalogOptionGroup, CatalogProduct } from "./types/catalogAdmin.types";
import type { ChoiceListInput } from "./types/sharedChoices.types";

export type ListSuggestion = {
  key: string;
  name: string;
  options: ChoiceListInput["options"];
  /** Names of the products that offer exactly these choices. */
  products: string[];
};

const NAMES: [RegExp, string][] = [
  [/sauce|dip/i, "Sauces"],
  [/side/i, "Sides"],
  [/drink|soda|flavou?r/i, "Drinks"],
  [/protein|meat/i, "Proteins"],
];

/** The same rule as `group_signature` in the backend; null when a list cannot stand in. */
function signature(group: CatalogOptionGroup): string | null {
  if (group.listId !== null || group.options.length < 2 || group.options.some((option) => option.defaultSelected)) return null;
  return JSON.stringify(group.options.map((option) => [option.name.toLowerCase(), option.priceAdjustment]));
}

export function listSuggestions(products: CatalogProduct[], taken: string[]): ListSuggestion[] {
  const found = new Map<string, { title: string; group: CatalogOptionGroup; products: Set<string> }>();
  for (const product of products) {
    for (const group of product.groups) {
      const key = signature(group);
      if (!key) continue;
      const entry = found.get(key) ?? { title: group.title, group, products: new Set<string>() };
      entry.products.add(product.name);
      found.set(key, entry);
    }
  }

  const names = new Set(taken.map(optionKey));
  return [...found]
    .filter(([, entry]) => entry.products.size > 1)
    .sort(([, left], [, right]) => right.products.size - left.products.size)
    .map(([key, { title, group, products: usedBy }]) => {
      const base = NAMES.find(([pattern]) => pattern.test(title))?.[1] ?? title;
      let name = base;
      for (let copy = 2; names.has(optionKey(name)); copy++) name = `${base} ${copy}`;
      names.add(optionKey(name));
      return {
        key,
        name,
        options: group.options.map((option) => ({ optionId: null, name: option.name, priceAdjustment: option.priceAdjustment })),
        products: [...usedBy],
      };
    });
}
