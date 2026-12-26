import { describe, expect, test } from "vitest";
import { canOpen, composeDish } from "@/src/features/food-art/composeDish";
import { layerProblems, previewInput, staysClosed } from "./dishPreview";
import { productNeeds, usesOf } from "./foodStudio";
import type { CatalogProduct } from "./types/catalogAdmin.types";
import type { FoodStudio, Ingredient, RecipePart } from "./types/foodStudio.types";

function ingredient(id: string, name: string, drawing: string | null, photo = false): Ingredient {
  return {
    id, name, kind: "topping", drawing, updatedAt: "",
    photos: photo ? [{ photoId: `${id}-photo`, state: "approved", aiMade: false, files: [{ url: `/${id}.webp`, width: 800, height: 400 }] }] : [],
  };
}
const layer = (ingredientId: string): RecipePart => ({ ingredientId, optionGroup: null, label: "", place: "stack", size: "normal" });
const slot = (optionGroup: string): RecipePart => ({ ingredientId: null, optionGroup, label: "", place: "stack", size: "normal" });

const group = (title: string, variantIds: string[], ...options: string[]): CatalogProduct["groups"][number] => ({
  groupId: `${title} ${variantIds}`, title, minSelect: 1, maxSelect: 1, variantIds, listId: null,
  options: options.map((name) => ({ optionId: name, name, priceAdjustment: null, defaultSelected: false })),
});
const product: CatalogProduct = {
  productId: "p", name: "Test sandwich", description: "", categoryId: "c", displayOrder: 0, status: "active", updatedAt: "",
  variants: [{ variantId: "v1", name: "Regular", optionGroups: [] }, { variantId: "v2", name: "Combo", optionGroups: [] }],
  groups: [
    group("Choose a Sauce", ["v1"], "No sauce", "BBQ"),
    group("Choose a Sauce", ["v2"], "BBQ"),
    group("Choose a Drink", ["v2"], "Coke"),
  ],
};
const studio: FoodStudio = {
  storageReady: true, recipes: [], links: [],
  ingredients: [
    ingredient("bun", "Bun", "bun-bottom", true), ingredient("top", "Bun top", "bun-top", true),
    ingredient("lettuce", "Lettuce", "lettuce"), ingredient("samosa", "Samosa", null), ingredient("kebab", "Kebab", null, true),
  ],
};
const texts = (parts: RecipePart[], productHasPhoto = false) =>
  layerProblems(parts, studio, product, productHasPhoto).map(({ index, text }) => [index, text]);

describe("what is missing", () => {
  test("a drawn dish needs a photo or drawing for each layer", () => {
    expect(texts([layer("bun"), layer("samosa")])).toEqual([[1, "Samosa needs a photo"]]);
  });

  test("a photographed product needs photos everywhere", () => {
    expect(texts([layer("bun"), layer("lettuce")], true)).toEqual([[1, "Lettuce needs a photo"]]);
  });

  test("one layer with only a photo means the others need theirs too", () => {
    expect(texts([layer("kebab"), layer("lettuce"), layer("bun")])).toEqual([[1, "Lettuce needs a photo"]]);
  });

  test("a question that is gone is reported", () => {
    expect(texts([layer("bun"), slot("Pick a dip"), slot("choose a  SAUCE")])).toEqual([[1, 'The question "Pick a dip" no longer exists']]);
  });

  test("a complete dish has no problems", () => {
    expect(texts([layer("bun"), layer("lettuce"), slot("Choose a Sauce"), layer("top")])).toEqual([]);
    expect(texts([layer("bun"), layer("top")], true)).toEqual([]);
  });

  test("a dish customers can open has no problems, and the other way around", () => {
    for (const parts of [[layer("bun"), layer("lettuce")], [layer("kebab"), layer("lettuce")], [layer("bun"), layer("samosa")], [layer("bun"), layer("top")]]) {
      for (const hasPhoto of [true, false]) {
        const opens = canOpen(composeDish(previewInput(product, "stack", parts, studio)), hasPhoto);
        expect(opens).toBe(texts(parts, hasPhoto).length === 0);
      }
    }
  });
});

describe("the preview", () => {
  test("chooses the first answer with a picture", () => {
    const dish = composeDish(previewInput(product, "stack", [layer("lettuce"), slot("Choose a Sauce"), layer("lettuce")], studio));
    expect(dish.parts.map((part) => part.label)).toEqual(["Lettuce", "BBQ", "Lettuce"]);
  });

  test("asks what the first size asks, and any question that is a layer", () => {
    const headings = (parts: RecipePart[]) => previewInput(product, "stack", parts, studio).groups.map((item) => item.heading);
    expect(headings([])).toEqual(["Choose a Sauce"]);
    expect(headings([slot("Choose a Drink")])).toEqual(["Choose a Sauce", "Choose a Drink"]);
  });

  test("without a style it shows the built-in drawing", () => {
    expect(previewInput(product, null, [layer("bun")], studio).arrangement).toBeUndefined();
  });
});

test("one size is not named, as in the product window", () => {
  const wings = { ...product, name: "Party Wings", description: "Five wings", variants: [{ variantId: "v1", name: "10 pc", optionGroups: [] }] };
  expect(previewInput(wings, null, [], studio).variantName).toBeUndefined();
});

test("says when customers cannot open what the preview shows apart", () => {
  const closed = (style: "stack" | "none" | null, hasPhoto: boolean) =>
    staysClosed(composeDish(previewInput(product, style, [layer("bun"), layer("lettuce")], studio)), style, hasPhoto);
  expect([closed(null, true), closed(null, false)]).toEqual([true, false]);
  expect([closed("stack", true), closed("stack", false)]).toEqual([true, false]);
  expect(closed("none", true)).toBe(false);
});

test("a customer's choice is not counted as an ingredient", () => {
  const used = { ...studio, recipes: [{ productId: "p", style: "stack" as const, updatedAt: "", parts: [layer("bun"), slot("Choose a Sauce")] }] };
  expect(productNeeds(product, used).total).toBe(1);
  expect(usesOf("bun", used, [product]).products).toHaveLength(1);
});
