import { describe, expect, it } from "vitest";
import { listSuggestions } from "./sharedChoices";
import type { CatalogOptionGroup, CatalogProduct } from "./types/catalogAdmin.types";

function group(title: string, names: string[], more: Partial<CatalogOptionGroup> = {}): CatalogOptionGroup {
  return {
    groupId: title, title, minSelect: 1, maxSelect: 1, variantIds: ["v"], listId: null,
    options: names.map((name) => ({ optionId: name, name, priceAdjustment: null, defaultSelected: false })),
    ...more,
  };
}

function product(name: string, groups: CatalogOptionGroup[]): CatalogProduct {
  return { productId: name, name, description: "", categoryId: "c", displayOrder: 0, status: "active", updatedAt: "", variants: [], groups };
}

describe("listSuggestions", () => {
  it("offers one list for the same choices, whatever the question is called", () => {
    const products = [
      product("Tenders", [group("Choose a Small Side", ["Fries", "Rice"])]),
      product("Family", [group("First Large Side", ["Fries", "Rice"]), group("Second Large Side", ["Fries", "Rice"])]),
    ];
    const [only, ...rest] = listSuggestions(products, []);
    expect(rest).toEqual([]);
    expect(only).toMatchObject({ name: "Sides", products: ["Tenders", "Family"] });
    expect(only.options.map((option) => option.name)).toEqual(["Fries", "Rice"]);
  });

  it("leaves out choices of one product, preselected ones, and shared ones", () => {
    const preselected = group("Sauce", ["Ranch", "Hot"]);
    preselected.options[0].defaultSelected = true;
    const shared = group("Drink", ["Coke", "Sprite"], { listId: "drinks" });
    const products = [
      product("A", [preselected, shared, group("Size", ["Big", "Small"])]),
      product("B", [preselected, shared]),
    ];
    expect(listSuggestions(products, [])).toEqual([]);
  });

  it("keeps lists with another order or price apart, with their own names", () => {
    const paid = group("Sauce", ["Ranch", "Hot"]);
    paid.options[1].priceAdjustment = "0.50";
    const products = ["A", "B"].map((name) => product(name, [group("Dip", ["Ranch", "Hot"]), paid]));
    expect(listSuggestions(products, ["sauces"]).map((item) => item.name)).toEqual(["Sauces 2", "Sauces 3"]);
  });
});
