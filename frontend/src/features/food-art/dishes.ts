/**
 * Pictures of the menu, built from parts in `public/food`. Most parts are cut
 * from the owner's menu boards; the rest are rendered drawings. Every part
 * has a place in the finished dish (`at`) and one when the dish is taken apart
 * (`open`), so the same parts give a plate, an exploded view, and the move
 * between them. How parts are made: `tools/food-art/README.md`.
 *
 * Positions are the part's centre in percent of a square stage. Later parts are
 * drawn in front. `label` names the part in the exploded view; use it only for
 * things the menu says are in the dish.
 */
export type DishPart = {
  part: string;
  label?: string;
  at: readonly [x: number, y: number];
  open: readonly [x: number, y: number];
  /** Width in percent of the stage. */
  width: number;
  rotate?: number;
  opacity?: number;
  /** Replaced by what the customer chooses; see `composeDish.ts`. */
  slot?: "sauce" | "protein" | "drink";
};

export type Dish = {
  parts: readonly DishPart[];
  /** Enlarges the finished dish, which needs less room than its parts. */
  zoom?: number;
};

type Extra = Pick<DishPart, "rotate" | "opacity" | "slot">;

function p(
  part: string,
  label: string | undefined,
  at: DishPart["at"],
  open: DishPart["open"],
  width: number,
  extra: Extra = {},
): DishPart {
  return { part, label, at, open, width, ...extra };
}

function sandwich(filling: string, fillingLabel: string, width: number): Dish {
  return {
    zoom: 1.5,
    parts: [
      p("bun-bottom", "Toasted bun", [50, 63], [50, 87], 50),
      p("sauce-layer", "Sauce", [50, 60], [50, 75], 44, { slot: "sauce" }),
      p(filling, fillingLabel, [50, 55], [50, 60], width),
      p("pickles", "Pickle", [50, 50], [50, 45], 26),
      p("lettuce", "Lettuce", [50, 48.5], [50, 30], 52),
      p("bun-top", undefined, [50, 40], [50, 13], 50),
    ],
  };
}

function bowl(...contents: DishPart[]): Dish {
  return { zoom: 1.35, parts: [p("bowl", undefined, [50, 65], [50, 80], 62), ...contents] };
}

function shake(name: string, label: string, ...extras: DishPart[]): Dish {
  return {
    zoom: 1.12,
    parts: [
      // Hidden behind the glass until the shake is taken apart.
      p(`${name}-scoop`, label, [50, 40], [70, 30], 29),
      ...extras,
      p(`${name}-shake`, undefined, [50, 50], [30, 50], 38),
    ],
  };
}

/** A dish with one picture, which does not come apart. */
function whole(name: string): Dish {
  return single(`dishes/${name}`, 82);
}

function single(part: string, width: number): Dish {
  return { parts: [p(part, undefined, [50, 50], [50, 50], width)] };
}

const biscuit = (at: DishPart["at"], open: DishPart["open"]) => p("biscuit", "Biscuit", at, open, 27);
const soda = (at: DishPart["at"], open: DishPart["open"]) => p("soda", "Drink", at, open, 32);

function kidsMeal(...main: DishPart[]): Dish {
  return {
    zoom: 1.12,
    parts: [
      p("soda", "Drink", [70, 42], [82, 38], 30),
      p("fries-plain", "Small side", [36, 42], [22, 38], 38),
      ...main,
    ],
  };
}

export const dishes = {
  "chicken-sandwich": sandwich("fillet", "Crispy chicken", 55),
  "fish-sandwich": sandwich("fish-fillet", "Crispy fish", 58),
  tenders: {
    zoom: 1.2,
    parts: [
      p("tender", undefined, [46, 40], [40, 16], 52, { rotate: -14 }),
      p("tender", "Crispy tenders", [54, 50], [58, 38], 54, { rotate: 8 }),
      p("tender", undefined, [40, 60], [36, 60], 54, { rotate: -5 }),
      p("sauce-honey", "Your sauce", [70, 68], [68, 82], 28),
    ],
  },
  "whole-wings": {
    zoom: 1.2,
    parts: [
      p("wing-whole", undefined, [44, 38], [36, 16], 54, { rotate: -8 }),
      p("wing-whole", "Whole wings", [56, 48], [62, 38], 54, { rotate: 10 }),
      p("wing-whole", undefined, [40, 60], [34, 60], 56, { rotate: -2 }),
      p("sauce-buffalo", "Your sauce", [72, 69], [70, 82], 28),
    ],
  },
  "party-wings": {
    zoom: 1.2,
    parts: [
      p("wing-flat", undefined, [38, 39], [26, 18], 38, { rotate: -18 }),
      p("drumette", "Party wings", [62, 40], [70, 18], 40, { rotate: 12 }),
      p("drumette", undefined, [34, 54], [24, 46], 42, { rotate: -20 }),
      p("wing-flat", undefined, [58, 54], [68, 47], 40, { rotate: 14 }),
      p("drumette", undefined, [44, 66], [32, 76], 42, { rotate: 4 }),
      p("sauce-hot", "Your sauce", [72, 68], [72, 78], 28),
    ],
  },
  nuggets: {
    zoom: 1.25,
    parts: [
      p("nugget", undefined, [40, 42], [28, 18], 28, { rotate: -10 }),
      p("nugget", "Crispy nuggets", [60, 42], [68, 20], 28, { rotate: 14 }),
      p("nugget", undefined, [31, 56], [18, 44], 29, { rotate: 8 }),
      p("nugget", undefined, [51, 54], [48, 46], 30, { rotate: -4 }),
      p("nugget", undefined, [42, 67], [32, 72], 30, { rotate: 6 }),
      p("sauce-honey", "Your sauce", [70, 65], [72, 72], 28),
    ],
  },
  shrimp: {
    zoom: 1.2,
    parts: [
      p("shrimp", undefined, [38, 32], [27, 13], 38, { rotate: -14 }),
      p("shrimp", "Shrimp", [60, 34], [70, 15], 38, { rotate: 12 }),
      p("shrimp", undefined, [32, 43], [25, 32], 38, { rotate: -8 }),
      p("shrimp", undefined, [58, 45], [69, 34], 38, { rotate: 8 }),
      p("shrimp", undefined, [36, 55], [27, 51], 38, { rotate: -12 }),
      p("shrimp", undefined, [60, 56], [70, 53], 38, { rotate: 10 }),
      p("shrimp", undefined, [30, 66], [25, 70], 38, { rotate: -4 }),
      p("shrimp", undefined, [48, 71], [32, 88], 38, { rotate: 6 }),
      p("sauce-hot", "Cocktail sauce", [72, 72], [70, 79], 27),
    ],
  },
  haddock: {
    zoom: 1.15,
    parts: [
      p("haddock", "Haddock", [50, 47], [50, 34], 74, { rotate: -6 }),
      p("sauce-ranch", "Tartar sauce", [66, 62], [58, 70], 29),
    ],
  },
  shawarma: {
    zoom: 1.3,
    parts: [
      p("flatbread", "Warm bread", [50, 62], [50, 83], 64),
      p("sauce-layer-white", "Garlic sauce", [50, 59], [50, 73], 42, { slot: "sauce" }),
      p("fries-cajun", "Fries", [48, 53], [30, 53], 34, { rotate: 74 }),
      p("meat-pieces", "Your protein", [50, 54], [60, 53], 44, { slot: "protein" }),
      p("pickles", "Pickle", [44, 48], [34, 30], 32),
      p("onion", "Roasted onion", [58, 45], [66, 27], 26),
    ],
  },
  "rice-platter": bowl(
    p("rice-yellow", "Premium rice", [50, 57], [50, 64], 52),
    p("salad", "Mixed salad", [38, 49], [28, 40], 34),
    p("chicken-pieces", "Your protein", [59, 48], [68, 40], 36, { slot: "protein" }),
    p("feta", "Feta", [47, 43], [36, 16], 18),
    p("chickpeas", "Chickpeas", [57, 58], [66, 17], 24),
  ),
  "crunchicks-platter": bowl(
    p("rice-yellow", "Premium rice", [50, 57], [50, 64], 52),
    p("salad", "Mixed salad", [38, 49], [28, 40], 34),
    p("meat-pieces", "Your protein", [59, 48], [68, 40], 36, { slot: "protein" }),
    p("feta", "Feta", [47, 43], [36, 16], 18),
    p("beans", "Red beans", [57, 58], [66, 17], 26),
  ),
  "loaded-fries": bowl(
    p("fries-cajun", undefined, [35, 51], [36, 65], 34, { rotate: -48 }),
    p("fries-cajun", "Cajun fries", [65, 51], [64, 65], 34, { rotate: 48 }),
    p("lettuce", "Lettuce", [38, 54], [70, 46], 28),
    p("chicken-pieces", "Your protein", [50, 57], [32, 46], 40, { slot: "protein" }),
    p("pickles", "Pickle", [64, 55], [70, 32], 24),
    p("cheese", "Melted cheese", [50, 52], [30, 12], 32),
    p("tomato", "Tomato", [40, 46], [30, 30], 23),
    p("onion", "Roasted onion", [53, 43], [69, 18], 20),
    p("jalapeno", "Jalapeño", [61, 46], [68, 7], 12),
  ),
  "cajun-fries": single("fries-cajun", 78),
  "plain-fries": single("fries-plain", 82),
  "cheesy-fries": {
    parts: [
      p("fries-plain", "Crisp fries", [50, 54], [50, 68], 78),
      p("cheese", "Cheese", [55, 50], [50, 24], 42),
    ],
  },
  "beans-and-rice": bowl(
    p("rice", "Rice", [50, 57], [50, 57], 52),
    p("beans", "Beans", [50, 49], [50, 30], 36),
  ),
  "mash-potato": bowl(p("mash", "Mash potato", [50, 55], [50, 44], 52)),
  "classic-rice": bowl(p("rice", "Rice", [50, 57], [50, 46], 52)),
  "flat-bread": {
    parts: [
      p("flatbread", undefined, [50, 58], [50, 70], 74, { rotate: 5 }),
      p("flatbread", "Flat bread", [50, 48], [50, 34], 74, { rotate: -4 }),
    ],
  },
  "pita-bread": {
    parts: [
      p("pita", undefined, [50, 58], [50, 70], 68, { rotate: 4 }),
      p("pita", "Pita bread", [50, 47], [50, 34], 68, { rotate: -5 }),
    ],
  },
  falafel: {
    zoom: 1.25,
    parts: [
      p("falafel", undefined, [37, 44], [26, 24], 27),
      p("falafel", "Falafel", [61, 43], [70, 24], 27, { rotate: 40 }),
      p("falafel", undefined, [49, 52], [48, 48], 28, { rotate: 80 }),
      p("falafel", undefined, [36, 62], [26, 72], 29, { rotate: 20 }),
      p("falafel", undefined, [62, 62], [70, 72], 29, { rotate: 120 }),
    ],
  },
  cheesecake: whole("cheesecake"),
  "funnel-cake": whole("funnel-cake"),
  "dubai-cup": whole("dubai-cup"),
  beignets: {
    zoom: 1.15,
    parts: [
      p("beignet", undefined, [37, 42], [32, 20], 38, { rotate: -8 }),
      p("beignet", "Powdered sugar", [63, 45], [62, 46], 38, { rotate: 8 }),
      p("beignet", undefined, [47, 62], [36, 78], 40),
    ],
  },
  can: { parts: [p("can", undefined, [50, 50], [50, 50], 38, { slot: "drink" })] },
  water: { parts: [p("bottle", undefined, [50, 50], [50, 50], 27)] },
  soda: single("soda", 46),
  "soda-cola": single("soda-cola", 46),
  "soda-diet": single("soda-diet", 46),
  "soda-pepper": single("soda-pepper", 46),
  "soda-lime": single("soda-lime", 46),
  "soda-orange": single("soda-orange", 46),
  "soda-strawberry": single("soda-strawberry", 46),
  "soda-apple": single("soda-apple", 46),
  "mango-smoothie": single("mango-smoothie", 52),
  "strawberry-smoothie": single("strawberry-smoothie", 52),
  "orange-smoothie": single("orange-smoothie", 52),
  "vanilla-shake": shake("vanilla", "Vanilla"),
  "chocolate-shake": single("chocolate-shake", 50),
  "strawberry-shake": shake("pink", "Strawberry", p("strawberry", undefined, [71, 76], [70, 70], 24)),
  "cookies-shake": shake("cookies", "Cookies", p("cookie", undefined, [71, 80], [70, 70], 30)),
  "family-meal": {
    zoom: 1.08,
    parts: [
      p("fries-cajun", "Large side", [26, 30], [22, 22], 36),
      biscuit([72, 34], [80, 14]),
      biscuit([82, 46], [84, 36]),
      p("tender", undefined, [48, 44], [48, 34], 42, { rotate: -10 }),
      p("wing-whole", "Wings or tenders", [60, 54], [50, 52], 44, { rotate: 8 }),
      p("tender", undefined, [36, 60], [26, 62], 44, { rotate: 6 }),
      p("sauce-honey", "Sauces", [70, 70], [76, 64], 23),
      p("sauce-hot", undefined, [49, 75], [50, 80], 23),
    ],
  },
  "kids-tenders": kidsMeal(
    p("tender", "Tenders", [44, 64], [34, 72], 46, { rotate: -6 }),
    p("tender", undefined, [54, 74], [62, 84], 46, { rotate: 8 }),
  ),
  "kids-nuggets": kidsMeal(
    p("nugget", "Nuggets", [36, 64], [24, 72], 25, { rotate: -8 }),
    p("nugget", undefined, [58, 63], [54, 68], 25, { rotate: 10 }),
    p("nugget", undefined, [46, 74], [40, 86], 26),
    p("nugget", undefined, [68, 73], [74, 84], 26, { rotate: 16 }),
  ),
  "kids-wings": kidsMeal(
    p("wing-whole", "Wings", [44, 63], [34, 70], 46, { rotate: -4 }),
    p("wing-whole", undefined, [54, 75], [62, 86], 46, { rotate: 8 }),
  ),
  /** What a combo adds to the main item. */
  combo: {
    zoom: 1.1,
    parts: [
      soda([72, 44], [82, 40]),
      p("fries-plain", "Small side", [32, 46], [22, 40], 46),
      biscuit([57, 70], [54, 72]),
    ],
  },
  biscuit: { parts: [p("biscuit", undefined, [50, 50], [50, 50], 64)] },
  "chicken-pieces": { parts: [p("chicken-pieces", undefined, [50, 50], [50, 50], 74)] },
  "meat-pieces": { parts: [p("meat-pieces", undefined, [50, 50], [50, 50], 74)] },
  "lamb-pieces": single("lamb-pieces", 74),
  "one-tender": { parts: [p("tender", undefined, [50, 50], [50, 50], 80, { rotate: -10 })] },
  lettuce: { parts: [p("lettuce", undefined, [50, 50], [50, 50], 76)] },
  cheese: { parts: [p("cheese", undefined, [50, 50], [50, 50], 70)] },
  "sauce-garlic": { parts: [p("sauce-garlic", undefined, [50, 50], [50, 50], 70)] },
  "sauce-chipotle": { parts: [p("sauce-chipotle", undefined, [50, 50], [50, 50], 70)] },
  "sauce-hot": { parts: [p("sauce-hot", undefined, [50, 50], [50, 50], 70)] },
  "sauce-buffalo": { parts: [p("sauce-buffalo", undefined, [50, 50], [50, 50], 70)] },
  "sauce-honey": { parts: [p("sauce-honey", undefined, [50, 50], [50, 50], 70)] },
  "sauce-bbq": { parts: [p("sauce-bbq", undefined, [50, 50], [50, 50], 70)] },
  "sauce-ranch": { parts: [p("sauce-ranch", undefined, [50, 50], [50, 50], 70)] },
} satisfies Record<string, Dish>;

export type DishId = keyof typeof dishes;
