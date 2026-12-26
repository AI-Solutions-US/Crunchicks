import { describe, expect, test } from "vitest";
import { canOpen, composeDish, type DishChoiceGroup, type LiveDishInput } from "./composeDish";
import type { DishLayer, DishStyle, RecipeArt } from "./ingredientArt";

const photo = { alt: "", files: [{ url: "/p/800.webp", width: 800, height: 400 }] };
const layer = (drawing: string, withPhoto = true): RecipeArt => ({ drawing, label: drawing, photo: withPhoto ? photo : undefined });
const sauces: DishChoiceGroup = {
  id: "sauce", heading: "Choose a Sauce", required: true,
  options: [
    { id: "ranch", label: "Ranch", art: "sauce-ranch" },
    { id: "bbq", label: "BBQ", art: "sauce-bbq", photo, kind: "sauce" },
    { id: "none", label: "No sauce", art: "chicken-sandwich", plain: true },
  ],
};
function sandwich(change: Partial<LiveDishInput> = {}): LiveDishInput {
  return { art: "chicken-sandwich", name: "Chicken Sandwich", description: "", needsVariant: false, groups: [], selections: {}, ...change };
}
const LAYERS = ["bun-bottom", "fillet", "pickles", "lettuce", "bun-top"];

describe("photos and drawings are never mixed", () => {
  test("one photo is not enough", () => {
    const dish = composeDish(sandwich({ recipe: [layer("lettuce")] }));
    expect(dish.look).toBe("drawings");
    expect(dish.parts.every((part) => !part.photo)).toBe(true);
    expect(dish.parts).toHaveLength(6);
  });

  test("a dish is photographed once all its fixed layers are", () => {
    const dish = composeDish(sandwich({ recipe: LAYERS.map((part) => layer(part)), groups: [sauces], selections: { sauce: ["ranch"] } }));
    expect(dish.look).toBe("photos");
    expect(dish.parts.map((part) => part.part)).toEqual(LAYERS);
    expect(dish.parts.every((part) => part.photo)).toBe(true);
  });

  test("a chosen sauce with a photo is beside a photographed sandwich", () => {
    const dish = composeDish(sandwich({ recipe: LAYERS.map((part) => layer(part)), groups: [sauces], selections: { sauce: ["bbq"] } }));
    expect(dish.parts.find((part) => part.label === "BBQ")).toMatchObject({ labelAt: "below", photo });
    expect(dish.look).toBe("photos");
  });

  test("a choice only a photo shows is left out of a drawn dish", () => {
    const side: DishChoiceGroup = { id: "side", heading: "Choose a Side", required: false, options: [{ id: "s", label: "Samosa", art: "chicken-sandwich", photo, kind: "side", drawn: false }] };
    const dish = composeDish(sandwich({ groups: [side], selections: { side: ["s"] } }));
    expect(dish.parts.some((part) => part.label === "Samosa")).toBe(false);
  });

  test("a photographed product opens only into photos", () => {
    const drawn = composeDish(sandwich());
    const photographed = composeDish(sandwich({ recipe: LAYERS.map((part) => layer(part)) }));
    expect(canOpen(drawn, false)).toBe(true);
    expect(canOpen(drawn, true)).toBe(false);
    expect(canOpen(photographed, true)).toBe(true);
  });
});

test("choosing to leave something out draws nothing and is an answer", () => {
  const dish = composeDish(sandwich({ groups: [sauces], selections: { sauce: ["none"] } }));
  expect(dish.parts.some((part) => part.ghost)).toBe(false);
  expect(dish.parts.map((part) => part.part)).toEqual(LAYERS);
});

describe("a dish that staff arranged", () => {
  const drawn = (drawing: string | null, label = drawing ?? "?", withPhoto = false): DishLayer => ({
    drawing, label, place: "stack", size: "normal", photo: withPhoto ? photo : undefined,
  });
  const slot = (optionGroup: string): DishLayer => ({ optionGroup, label: "", place: "stack", size: "normal" });
  const proteins: DishChoiceGroup = {
    id: "protein", heading: "Choose  a protein", required: true,
    options: [
      { id: "tender", label: "Crispy tenders", art: "tenders", photo },
      { id: "beef", label: "Beef", art: "meat-pieces" },
    ],
  };
  const dishOf = (style: DishStyle, layers: DishLayer[], change: Partial<LiveDishInput> = {}) =>
    composeDish(sandwich({ name: "Samosa stack", art: "tenders", arrangement: { style, layers }, ...change }));
  const stack = [drawn("bun-bottom"), drawn("lettuce"), drawn("bun-top")];
  const inOrder = (dish: ReturnType<typeof composeDish>) =>
    dish.parts.filter((part) => part.labelAt !== "below").sort((a, b) => b.open.y - a.open.y).map((part) => part.label);

  test("follows their order from the bottom to the top", () => {
    const dish = dishOf("stack", [drawn("bun-bottom"), drawn("tomato"), drawn("lettuce"), drawn("bun-top")]);
    expect(inOrder(dish)).toEqual(["bun-bottom", "tomato", "lettuce", "bun-top"]);
    expect(dish).toMatchObject({ comesApart: true, look: "drawings" });
  });

  test("puts the customer's choice in its place", () => {
    const layers = [stack[0], slot("choose a PROTEIN"), stack[2]];
    const open = dishOf("stack", layers, { groups: [proteins] });
    expect(open.parts.map((part) => [part.label, part.ghost])).toEqual([["bun-bottom", false], ["Protein", true], ["bun-top", false]]);
    const chosen = dishOf("stack", layers, { groups: [proteins], selections: { protein: ["beef"] } });
    expect(inOrder(chosen)).toEqual(["bun-bottom", "Beef", "bun-top"]);
  });

  test("skips a question that no longer exists", () => {
    expect(inOrder(dishOf("stack", [stack[0], slot("Old question"), stack[2]]))).toEqual(["bun-bottom", "bun-top"]);
  });

  test("stays closed while a layer has no picture", () => {
    const dish = dishOf("stack", [...stack, drawn(null, "Samosa")]);
    expect(dish.comesApart).toBe(false);
    expect(dish.parts.some((part) => part.label === "Samosa")).toBe(false);
  });

  test("does not name the bowl the food is in", () => {
    const dish = dishOf("bowl", [drawn("bowl", "Empty bowl"), drawn("rice", "Rice")]);
    expect(dish.parts.map((part) => part.label)).toEqual([undefined, "Rice"]);
  });

  test("stays closed when only some layers have a photo and only others a drawing", () => {
    const dish = dishOf("stack", [...stack, { ...drawn(null, "Samosa"), photo } as DishLayer]);
    expect(dish.comesApart).toBe(false);
    expect(dish.parts.every((part) => part.part)).toBe(true);
  });

  test("spreads a sauce inside a drawn stack, and puts its photo beside a photographed one", () => {
    const layers = (withPhoto: boolean) => [drawn("bun-bottom", "Bun", withPhoto), slot("Choose a Sauce"), drawn("bun-top", "Top", withPhoto)];
    const change = { groups: [sauces], selections: { sauce: ["bbq"] } };
    expect(dishOf("stack", layers(false), change).parts[1]).toMatchObject({ part: "sauce-layer", label: "BBQ", labelAt: expect.stringMatching(/left|right/) });
    const photographed = dishOf("stack", layers(true), change);
    expect(photographed.look).toBe("photos");
    expect(photographed.parts.find((part) => part.label === "BBQ")).toMatchObject({ labelAt: "below", photo });
  });

  test("shows a side beside the dish", () => {
    const side: DishLayer = { drawing: "biscuit", label: "Biscuit", place: "side", size: "normal" };
    expect(dishOf("stack", [...stack, side]).parts.at(-1)).toMatchObject({ label: "Biscuit", labelAt: "below" });
  });

  test("keeps a photo in its shape", () => {
    const tall = { alt: "", files: [{ url: "/t.webp", width: 400, height: 800 }] };
    const layers = [drawn("bun-bottom", "Bun", true), { ...drawn("bun-top", "Tall"), photo: tall }];
    const dish = dishOf("stack", layers);
    // Both are 48 wide before they are fitted; the tall one is not narrowed twice.
    expect(dish.parts[0].width).toBeCloseTo(dish.parts[1].width);
  });

  test("never opens when staff say so", () => {
    expect(composeDish(sandwich({ arrangement: { style: "none", layers: stack } })).comesApart).toBe(false);
  });
});

test("a dish nobody arranged is as it was", () => {
  const dish = composeDish(sandwich());
  expect(dish.parts.map((part) => part.open.y)).toEqual([87, 75, 60, 45, 30, 13].map((y) => 50 + (y - 50) * 0.8));
  expect(dish.comesApart).toBe(true);
});
