import { expect, test } from "vitest";
import { linkChanges, linksOf, pictureOf, productsOffering, unsavedPicks, uploadTarget, type PictureRow } from "./optionPictures";
import type { CatalogProduct } from "./types/catalogAdmin.types";
import type { FoodStudio, Ingredient } from "./types/foodStudio.types";

const links = linksOf([
  { optionName: "Ranch", ingredientId: "ranch" },
  { optionName: "BBQ", ingredientId: "bbq" },
]);
const row = (name: string, savedName: string | null = null, pick: PictureRow["pick"] = null): PictureRow => ({ name, savedName, pick });

function ingredient(id: string, name: string, photo = false): Ingredient {
  return {
    id, name, kind: "sauce", drawing: null, updatedAt: "",
    photos: photo ? [{ photoId: "x", state: "approved", aiMade: false, files: [] }] : [],
  };
}
function product(productId: string, ...options: string[]): CatalogProduct {
  return {
    productId, name: productId, description: "", categoryId: "c", displayOrder: 0, status: "active", updatedAt: "", variants: [],
    groups: [{
      groupId: "g", title: "Choose a Sauce", minSelect: 0, maxSelect: 1, variantIds: [], listId: null,
      options: options.map((name) => ({ optionId: name, name, priceAdjustment: null, defaultSelected: false })),
    }],
  };
}
const studio = (ingredients: Ingredient[], used: FoodStudio["links"] = []): FoodStudio => ({
  storageReady: true, ingredients, recipes: [], links: used,
});

test("a known name shows its picture by itself", () => {
  expect(pictureOf(row("  RANCH "), links)).toBe("ranch");
  expect(pictureOf(row("Mango"), links)).toBeNull();
});

test("a renamed option keeps its picture", () => {
  const rows = [row("House ranch", "Ranch")];
  expect(pictureOf(rows[0], links)).toBe("ranch");
  // Nothing is said about "Ranch", so its link stays for other products.
  expect(linkChanges(rows, links)).toEqual([{ optionName: "House ranch", ingredientId: "ranch" }]);
});

test("an existing picture wins over one that is carried along", () => {
  const rows = [row("BBQ", "Ranch", { forKey: "ranch", ingredientId: "mango" })];
  expect(pictureOf(rows[0], links)).toBe("bbq");
  expect(linkChanges(rows, links)).toEqual([]);
});

test("a picture chosen before the name was changed is carried along", () => {
  expect(pictureOf(row("Mango hot", null, { forKey: "mango", ingredientId: "mango" }), links)).toBe("mango");
});

test("choosing no picture takes the link away", () => {
  expect(linkChanges([row("Ranch", "Ranch", { forKey: "ranch", ingredientId: null })], links)).toEqual([
    { optionName: "Ranch", ingredientId: null },
  ]);
});

test("the same choice in two questions is saved once, with the picture that was chosen", () => {
  const pick = { forKey: "ranch", ingredientId: "new" };
  const once = [{ optionName: "Ranch", ingredientId: "new" }];
  expect(linkChanges([row("Ranch", "Ranch"), row("Ranch", "Ranch", pick)], links)).toEqual(once);
  expect(linkChanges([row("Ranch", "Ranch", pick), row("Ranch", "Ranch")], links)).toEqual(once);
});

test("saves nothing when nothing changed", () => {
  expect(linkChanges([row("Ranch", "Ranch"), row("Plain", "Plain"), row(" ")], links)).toEqual([]);
});

test("counts the products that offer a choice", () => {
  expect(productsOffering("ranch", [product("a", "Ranch", "BBQ"), product("b", "RANCH"), product("c", "BBQ")])).toBe(2);
});

test("a new picture needs no approval", () => {
  expect(uploadTarget("Mango", studio([ingredient("ranch", "Ranch")]), [])).toEqual({
    ingredient: null, needsApproval: false, usedIn: 0,
  });
});

test("a picture in use needs approval", () => {
  const ranch = ingredient("ranch", "Ranch", true);
  const library = studio([ranch], [{ optionName: "Ranch", ingredientId: "ranch" }]);
  expect(uploadTarget("ranch", library, [product("a", "Ranch"), product("b", "Ranch")])).toEqual({
    ingredient: ranch, needsApproval: true, usedIn: 2,
  });
});

test("an upload that failed halfway is picked up again", () => {
  const mango = ingredient("mango", "Mango");
  expect(uploadTarget("Mango", studio([mango]), [product("a", "Mango")])).toEqual({
    ingredient: mango, needsApproval: false, usedIn: 0,
  });
});

test("pictures that still have to be saved outlive a renamed choice being saved", () => {
  const changes = linkChanges([row("House ranch", "Ranch"), row("BBQ", "BBQ")], links);
  const picks = unsavedPicks(changes);
  // After the options are saved, the old name is gone; the picture is not. The
  // server may return the choices in another order, so they are found by name.
  const saved = ["BBQ", "House ranch"].map((name) => row(name, name, picks.get(name.toLowerCase()) ?? null));
  expect(linkChanges(saved, links)).toEqual(changes);
  expect(changes).toEqual([{ optionName: "House ranch", ingredientId: "ranch" }]);
});
