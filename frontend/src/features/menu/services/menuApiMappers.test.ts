import { describe, expect, test } from "vitest";
import type { ApiIngredient, ApiModifierGroup, ApiProductDetailResponse, ApiRecipePart } from "../types/menuApi.types";
import { mapApiModifierGroups, mapApiProductCustomization } from "./menuApiMappers";

const files = [{ url: "/p/400.webp", width: 400, height: 300 }];

function choice(name: string, ingredient: ApiIngredient | null = null) {
  const group: ApiModifierGroup = {
    id: "g", slotKey: "g", title: "Choose", presentationHint: "cards", required: false, minSelect: 0, maxSelect: 1, displayOrder: 0,
    options: [{ id: "o", name, priceAdjustment: null, defaultSelected: false, minQuantity: 1, maxQuantity: 1, displayOrder: 0, ingredient }],
  };
  return mapApiModifierGroups([group], "chicken-sandwich")[0].options[0];
}

test("a choice nothing matches shows only its name", () => {
  expect(choice("Extra crispy").plain).toBe(true);
});

test("leaving something out shows only its name", () => {
  expect(choice("No ranch").plain).toBe(true);
  expect(choice("Without cheese fries").plain).toBe(true);
});

test("a choice with a drawing of its own shows it", () => {
  expect(choice("Ranch")).toMatchObject({ art: "sauce-ranch" });
  expect(choice("Ranch").plain).toBeUndefined();
});

test("a linked photo is always shown", () => {
  const linked = choice("No ranch", { id: "x", name: "X", kind: "other", drawing: null, files, aiMade: false });
  expect(linked.plain).toBeUndefined();
  expect(linked.photo?.files).toEqual(files);
});

test("a linked ingredient without any picture shows only the name", () => {
  expect(choice("Extra crispy", { id: "x", name: "X", kind: "other", drawing: null, files: [], aiMade: false }).plain).toBe(true);
});

describe("the arrangement of a product", () => {
  const lettuce: ApiIngredient = { id: "l", name: "Lettuce", kind: "topping", drawing: "lettuce", files: [], aiMade: false };
  function detail(recipeStyle: ApiProductDetailResponse["recipeStyle"], recipe: ApiRecipePart[]): ApiProductDetailResponse {
    return {
      restaurantId: "a", releaseId: "r", currency: "USD", variants: [], recipeStyle, recipe,
      product: { id: "p", name: "Wrap", description: "", mediaRefs: [], categoryIds: [], displayOrder: 0, status: "active", fromPrice: null, variantCount: 0, available: true },
    };
  }
  const parts: ApiRecipePart[] = [
    { ingredient: lettuce, optionGroup: null, label: "", place: "stack", size: "large" },
    { ingredient: null, optionGroup: "Choose a Sauce", label: "", place: "stack", size: "normal" },
  ];

  test("is left out when nobody set it up", () => {
    const { arrangement, recipe } = mapApiProductCustomization(detail(null, parts));
    expect(arrangement).toBeUndefined();
    expect(recipe).toEqual([{ drawing: "lettuce", label: "Lettuce", photo: undefined }]);
  });

  test("has the layers in order, and the customer's choice", () => {
    expect(mapApiProductCustomization(detail("stack", parts)).arrangement).toEqual({
      style: "stack",
      layers: [
        { label: "Lettuce", place: "stack", size: "large", drawing: "lettuce", photo: undefined },
        { label: "", place: "stack", size: "normal", optionGroup: "Choose a Sauce" },
      ],
    });
  });
});
