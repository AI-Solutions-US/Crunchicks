import { dishes, type Dish, type DishId } from "./dishes";
import { partDrawings, vesselDrawings } from "./ingredientArt";

/** First match wins, so specific names come before general ones. */
const rules: readonly (readonly [RegExp, DishId])[] = [
  // Sauces first: "Garlic Parmesan" or "Hot Honey" name nothing else.
  [/chipotle|boss/, "sauce-chipotle"],
  [/hot honey|honey mustard|country sweet/, "sauce-honey"],
  [/bbq|barbecue|molasses/, "sauce-bbq"],
  [/buffalo/, "sauce-buffalo"],
  [/louisiana hot|cocktail/, "sauce-hot"],
  [/tartar|white sauce|ranch|mayo/, "sauce-ranch"],
  [/garlic/, "sauce-garlic"],

  [/loaded/, "loaded-fries"],
  [/shawarma|gyro|wrap/, "shawarma"],
  [/crunchicks.*platter/, "crunchicks-platter"],
  [/platter/, "rice-platter"],
  [/family/, "family-meal"],
  [/tender.*meal/, "kids-tenders"],
  [/nugget.*meal/, "kids-nuggets"],
  [/wing.*meal/, "kids-wings"],
  [/fish.*(sandwich|burger)/, "fish-sandwich"],
  [/sandwich|burger/, "chicken-sandwich"],
  [/party wing|drumette/, "party-wings"],
  [/wing/, "whole-wings"],
  [/nugget/, "nuggets"],
  [/tender/, "tenders"],
  [/shrimp|seafood/, "shrimp"],
  [/haddock|fish/, "haddock"],

  [/funnel/, "funnel-cake"],
  [/chees.*fries/, "cheesy-fries"],
  [/cajun.*fries/, "cajun-fries"],
  [/fries/, "plain-fries"],
  [/beans/, "beans-and-rice"],
  [/rice/, "classic-rice"],
  [/mash/, "mash-potato"],
  [/pita/, "pita-bread"],
  [/flat ?bread|bread/, "flat-bread"],
  [/falafel/, "falafel"],
  [/biscuit/, "biscuit"],

  [/dubai/, "dubai-cup"],
  [/cheese ?cake/, "cheesecake"],
  [/beignet/, "beignets"],

  [/mango/, "mango-smoothie"],
  [/^diet/, "soda-diet"],
  [/^(coke|coca|cola|pepsi)/, "soda-cola"],
  [/^dr\.? ?pepper/, "soda-pepper"],
  [/^(sprite|7 ?up|lemon.?lime)/, "soda-lime"],
  [/^fanta orange|orange soda/, "soda-orange"],
  [/^fanta strawberry|strawberry soda/, "soda-strawberry"],
  [/apple juice/, "soda-apple"],
  [/fanta|\bcoke|\bcola|sprite|dr\.? pepper|soda|fountain|juice|lemonade|\btea\b/, "soda"],
  [/strawberry.*(shake)/, "strawberry-shake"],
  [/strawberry/, "strawberry-smoothie"],
  [/orange/, "orange-smoothie"],
  [/smoothie/, "mango-smoothie"],
  [/cookies/, "cookies-shake"],
  [/chocolate/, "chocolate-shake"],
  [/shake|vanilla/, "vanilla-shake"],
  [/water/, "water"],
  [/\bcan\b/, "can"],
  [/drink|beverage/, "soda"],

  [/lamb/, "lamb-pieces"],
  [/beef|steak/, "meat-pieces"],
  [/grilled/, "chicken-pieces"],
  [/crispy chicken/, "one-tender"],
  [/^lettuce/, "lettuce"],
  [/^cheese/, "cheese"],
  [/combo/, "combo"],
];

/** The picture for a menu name, or undefined when nothing fits. */
export function dishFor(name: string): DishId | undefined {
  const text = name.toLowerCase();
  return rules.find(([pattern]) => pattern.test(text))?.[1];
}

/** The drawing of a choice. "No ranch" and "Without cheese" show nothing. */
export function choiceDrawing(name: string): DishId | undefined {
  return /^\s*(no|without)\b/i.test(name) ? undefined : dishFor(name);
}

/** Names used by demo data and by bags saved before dishes existed. */
const aliases: Record<string, DishId> = {
  sandwich: "chicken-sandwich",
  "spicy-sandwich": "chicken-sandwich",
  pie: "beignets",
  wings: "whole-wings",
  wrap: "shawarma",
  fries: "cajun-fries",
  sides: "cajun-fries",
  drink: "soda",
  sauce: "sauce-honey",
  seafood: "shrimp",
  meal: "family-meal",
  family: "family-meal",
  limited: "loaded-fries",
  foundation: "family-meal",
  hero: "chicken-sandwich",
  chicken: "tenders",
};

export const DEFAULT_DISH: DishId = "tenders";

/** The dish behind a dish ID or demo name; undefined for a single ingredient. */
export function dishIdOf(art: string): DishId | undefined {
  if (art in dishes) return art as DishId;
  if (art in aliases) return aliases[art];
  return art in partDrawings || art in vesselDrawings ? undefined : DEFAULT_DISH;
}

export function getDish(art: string): Dish {
  const id = dishIdOf(art);
  // A drawing of one ingredient, chosen in the Food Studio.
  return id ? dishes[id] : { parts: [{ part: art, at: [50, 50], open: [50, 50], width: 74 }] };
}
