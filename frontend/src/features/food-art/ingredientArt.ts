import type { Photo } from "@/src/lib/photo";
import type { LayerSize } from "./arrange";
import { dishes, type DishId } from "./dishes";

/**
 * How an ingredient from the Food Studio is drawn: its approved photo or, until
 * there is one, a drawing. A drawing is a file in `public/food`, or a dish made
 * of several files, such as fries in a cup.
 */

export const ingredientKinds = {
  bread: "Bread",
  protein: "Protein",
  topping: "Topping",
  sauce: "Sauce",
  side: "Side",
  drink: "Drink",
  other: "Other",
} as const;

export type IngredientKind = keyof typeof ingredientKinds;

/** An ingredient of a product, as the picture needs it. */
export type RecipeArt = { drawing: string; label: string; photo?: Photo };

/** How a dish comes apart: layers on top of each other, things in a bowl, or not at all. */
export type DishStyle = "stack" | "bowl" | "none";

/** One layer of a dish that staff arranged: an ingredient, or what is chosen in a question. */
export type DishLayer = { label: string; place: "stack" | "side"; size: LayerSize } & (
  | { optionGroup: string }
  | { optionGroup?: undefined; drawing: string | null; photo?: Photo }
);

/** From the bottom to the top. */
export type Arrangement = { style: DishStyle; layers: readonly DishLayer[] };

/** Drawings of one ingredient that staff can choose, with a name to start from. */
export const partDrawings: Record<string, { name: string; kind: IngredientKind }> = {
  "bun-top": { name: "Bun top", kind: "bread" },
  "bun-bottom": { name: "Bun bottom", kind: "bread" },
  flatbread: { name: "Flat bread", kind: "bread" },
  pita: { name: "Pita bread", kind: "bread" },
  biscuit: { name: "Biscuit", kind: "bread" },
  fillet: { name: "Chicken fillet", kind: "protein" },
  "fish-fillet": { name: "Fish fillet", kind: "protein" },
  tender: { name: "Crispy tenders", kind: "protein" },
  "wing-whole": { name: "Whole wings", kind: "protein" },
  drumette: { name: "Party wings", kind: "protein" },
  "wing-flat": { name: "Wing flat", kind: "protein" },
  nugget: { name: "Crispy nuggets", kind: "protein" },
  shrimp: { name: "Butterfly shrimp", kind: "protein" },
  haddock: { name: "Haddock", kind: "protein" },
  falafel: { name: "Falafel", kind: "protein" },
  "chicken-pieces": { name: "Chicken pieces", kind: "protein" },
  "meat-pieces": { name: "Beef pieces", kind: "protein" },
  "lamb-pieces": { name: "Lamb pieces", kind: "protein" },
  lettuce: { name: "Lettuce", kind: "topping" },
  tomato: { name: "Tomato", kind: "topping" },
  onion: { name: "Roasted onion", kind: "topping" },
  pickles: { name: "Pickles", kind: "topping" },
  jalapeno: { name: "Jalapeño", kind: "topping" },
  cheese: { name: "Cheese", kind: "topping" },
  feta: { name: "Feta", kind: "topping" },
  chickpeas: { name: "Chickpeas", kind: "topping" },
  salad: { name: "Mixed salad", kind: "topping" },
  beans: { name: "Red beans", kind: "topping" },
  rice: { name: "White rice", kind: "side" },
  "rice-yellow": { name: "Premium rice", kind: "side" },
  mash: { name: "Mash", kind: "side" },
  "fries-plain": { name: "Fries", kind: "side" },
  "fries-cajun": { name: "Seasoned fries", kind: "side" },
  "sauce-garlic": { name: "Garlic sauce cup", kind: "sauce" },
  "sauce-chipotle": { name: "Chipotle sauce cup", kind: "sauce" },
  "sauce-hot": { name: "Hot sauce cup", kind: "sauce" },
  "sauce-buffalo": { name: "Buffalo sauce cup", kind: "sauce" },
  "sauce-honey": { name: "Honey sauce cup", kind: "sauce" },
  "sauce-bbq": { name: "BBQ sauce cup", kind: "sauce" },
  "sauce-ranch": { name: "White sauce cup", kind: "sauce" },
  soda: { name: "Drink", kind: "drink" },
  "soda-cola": { name: "Cola", kind: "drink" },
  "soda-diet": { name: "Diet cola", kind: "drink" },
  "soda-pepper": { name: "Pepper soda", kind: "drink" },
  "soda-lime": { name: "Lemon-lime soda", kind: "drink" },
  "soda-orange": { name: "Orange soda", kind: "drink" },
  "soda-strawberry": { name: "Strawberry soda", kind: "drink" },
  "soda-apple": { name: "Apple juice", kind: "drink" },
  can: { name: "Can", kind: "drink" },
  bottle: { name: "Water bottle", kind: "drink" },
  mango: { name: "Mango", kind: "other" },
  strawberry: { name: "Strawberry", kind: "other" },
  strawberries: { name: "Strawberries", kind: "other" },
  orange: { name: "Orange", kind: "other" },
  "vanilla-scoop": { name: "Vanilla ice cream", kind: "other" },
  "chocolate-scoop": { name: "Chocolate ice cream", kind: "other" },
  "pink-scoop": { name: "Strawberry ice cream", kind: "other" },
  "cookies-scoop": { name: "Cookies ice cream", kind: "other" },
  "choc-sauce": { name: "Melted chocolate", kind: "other" },
  kataifi: { name: "Pistachio topping", kind: "other" },
  cheesecake: { name: "Cheesecake filling", kind: "other" },
  "cheesecake-crust": { name: "Cheesecake crust", kind: "other" },
  beignet: { name: "Beignet", kind: "other" },
  funnel: { name: "Funnel cake fries", kind: "other" },
};

/** What food is served in. Kept apart, so it never stands for the food inside. */
export const vesselDrawings: Record<string, { name: string; kind: IngredientKind }> = {
  bowl: { name: "Empty bowl", kind: "other" },
};

/**
 * Drawings made of several files. `parts` are the files a photo of it can stand
 * for; none when it is served in a cup or bowl, which would be shown twice.
 */
export const dishDrawings: Partial<Record<DishId, { name: string; kind: IngredientKind; parts: string[] }>> = {
  "cajun-fries": { name: "Cajun fries in a cup", kind: "side", parts: [] },
  "plain-fries": { name: "Plain fries in a cup", kind: "side", parts: [] },
  "cheesy-fries": { name: "Cheesy fries in a cup", kind: "side", parts: [] },
  "beans-and-rice": { name: "Beans and rice in a bowl", kind: "side", parts: [] },
  "mash-potato": { name: "Mash potato in a bowl", kind: "side", parts: [] },
  "classic-rice": { name: "Rice in a bowl", kind: "side", parts: [] },
  tenders: { name: "Tenders", kind: "protein", parts: ["tender"] },
  "one-tender": { name: "One tender", kind: "protein", parts: ["tender"] },
  "whole-wings": { name: "Whole wings", kind: "protein", parts: ["wing-whole"] },
  "party-wings": { name: "Party wings", kind: "protein", parts: ["drumette", "wing-flat"] },
  nuggets: { name: "Nuggets", kind: "protein", parts: ["nugget"] },
};

/** The files in `public/food` a drawing stands for. */
export function partsOf(drawing: string): string[] {
  return dishDrawings[drawing as DishId]?.parts ?? (drawing in partDrawings ? [drawing] : []);
}

/** One file that shows a dish or drawing by itself. */
export function mainPart(art: string): string {
  if (art in partDrawings) return art;
  return dishes[art as DishId]?.parts.find(({ part }) => part in partDrawings)?.part ?? art;
}
