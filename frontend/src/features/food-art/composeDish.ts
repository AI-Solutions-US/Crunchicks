import type { Photo } from "@/src/lib/photo";
import { arrangeBowl, arrangeStack } from "./arrange";
import { getDish } from "./dishFor";
import type { DishPart } from "./dishes";
import { drawingAspect } from "./drawingSizes";
import { mainPart, partsOf, vesselDrawings, type Arrangement, type DishLayer, type IngredientKind, type RecipeArt } from "./ingredientArt";

/**
 * The picture in the product window, built from what the customer has chosen:
 * the main item with its number of pieces, and next to it the sauces, sides,
 * and drink. A choice still to be made is shown faded, so the picture also says
 * what is missing. Everything shown comes from the menu's names, options, and
 * description. A dish is shown in photos once everything that is always in it
 * has an approved one; until then it is drawn. The two are never mixed.
 */

type Choice = {
  id: string;
  label: string;
  art: string;
  /** Both come from the ingredient staff linked to this choice, if any. */
  photo?: Photo;
  kind?: IngredientKind;
  /** Nothing shows this choice, such as "No ice". */
  plain?: true;
  /** `art` is a stand-in, so without the photo there is no picture of it. */
  drawn?: false;
};

export type DishChoiceGroup = {
  id: string;
  heading: string;
  required: boolean;
  options: readonly Choice[];
};

export type LiveDishInput = {
  art: string;
  name: string;
  description: string;
  /** The chosen size, or undefined while the customer still has to choose. */
  variantName?: string;
  needsVariant: boolean;
  /** Without the size group. */
  groups: readonly DishChoiceGroup[];
  selections: Readonly<Record<string, readonly string[]>>;
  /** What staff say is in the product. */
  recipe?: readonly RecipeArt[];
  /** How staff arranged the dish; without it, the built-in drawing is used. */
  arrangement?: Arrangement;
};

type Place = { x: number; y: number; scale: number };

export type LivePart = {
  key: string;
  part: string;
  /** Shown in place of the drawing `part`. */
  photo?: Photo;
  /** `width` already fits the shape of the photo. */
  fitted?: boolean;
  width: number;
  rotate: number;
  opacity?: number;
  label?: string;
  labelAt: "left" | "right" | "below";
  /** Distance from the centre to a label below, before scaling. */
  drop: number;
  /** Still to be chosen. */
  ghost: boolean;
  /** Served and apart, in a tall frame and in a wide one. */
  at: Place;
  open: Place;
  wideAt: Place;
  wideOpen: Place;
};

export type LiveDish = { parts: LivePart[]; comesApart: boolean; look: "photos" | "drawings" };

/** A product with a photo never turns into a drawing. */
export function canOpen(dish: LiveDish, productHasPhoto: boolean): boolean {
  return dish.comesApart && (!productHasPhoto || dish.look === "photos");
}

type Kind = "sauce" | "protein" | "topping" | "side" | "drink";

const SIDES = new Set(["cajun-fries", "plain-fries", "cheesy-fries", "beans-and-rice", "mash-potato", "classic-rice"]);
const PROTEINS = new Set([
  "meat-pieces", "lamb-pieces", "chicken-pieces", "one-tender", "tenders", "whole-wings", "party-wings", "nuggets", "falafel", "shrimp", "haddock",
]);

export function kindOf(option: Choice, heading: string): Kind | undefined {
  if (option.kind) return option.kind === "bread" || option.kind === "other" ? "side" : option.kind;
  if (option.art.startsWith("soda") || option.art === "can" || option.art === "water") return "drink";
  if (SIDES.has(option.art)) return "side";
  if (option.art.startsWith("sauce-") || /sauce/i.test(`${option.label} ${heading}`)) return "sauce";
  if (option.art === "lettuce" || option.art === "cheese") return "topping";
  return PROTEINS.has(option.art) ? "protein" : undefined;
}

/** "Classic (Garlic Sauce)" is a style with its sauce in brackets. */
function shortLabel(label: string): string {
  return /\(([^)]+)\)/.exec(label)?.[1] ?? label;
}

/** "Choose a Small Side" becomes "Small side", short enough for the picture. */
function openLabel(heading: string): string {
  const rest = heading.trim().replace(/\s+/g, " ").replace(/^choose (?:an? |your |up to )?/i, "").replace(/dipping /i, "").toLowerCase();
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

function sauceLayer(label: string): string {
  if (/chipotle/i.test(label)) return "sauce-layer";
  if (/spicy|hot|buffalo/i.test(label)) return "sauce-layer-spicy";
  return /garlic|mayo|tartar|white|ranch/i.test(label) ? "sauce-layer-white" : "sauce-layer";
}

/** Food sold by the piece: its parts, plural name, and height per width. */
const PIECES: Record<string, { parts: string[]; label: string; aspect: number; width: number }> = {
  tenders: { parts: ["tender"], label: "crispy tenders", aspect: 0.38, width: 54 },
  "whole-wings": { parts: ["wing-whole"], label: "whole wings", aspect: 0.4, width: 54 },
  "party-wings": { parts: ["drumette", "wing-flat"], label: "party wings", aspect: 0.46, width: 40 },
  nuggets: { parts: ["nugget"], label: "crispy nuggets", aspect: 0.5, width: 34 },
  falafel: { parts: ["falafel"], label: "falafel", aspect: 0.87, width: 28 },
  "flat-bread": { parts: ["flatbread"], label: "flat breads", aspect: 0.45, width: 64 },
  "pita-bread": { parts: ["pita"], label: "pita breads", aspect: 0.48, width: 62 },
  shrimp: { parts: ["shrimp"], label: "shrimp", aspect: 0.32, width: 46 },
  haddock: { parts: ["haddock"], label: "haddock pieces", aspect: 0.32, width: 66 },
  beignets: { parts: ["beignet"], label: "beignets", aspect: 0.69, width: 38 },
};
const PIECES_OF: Record<string, string> = {
  "kids-tenders": "tenders",
  "kids-nuggets": "nuggets",
  "kids-wings": "whole-wings",
  "one-tender": "tenders",
  tender: "tenders",
  "wing-whole": "whole-wings",
  drumette: "party-wings",
  nugget: "nuggets",
};
const MAX_PIECES = 24;
const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** From the size, the name, or a description such as "Eight crispy shrimp". */
function countPieces(input: LiveDishInput): number | undefined {
  const match =
    /(\d+)\s*pc/i.exec(input.variantName ?? "") ??
    /(\d+)\s*(?:pc|tender|nugget|wing)/i.exec(input.name) ??
    (/combo/i.test(input.variantName ?? "") ? /combo has (\w+)/i.exec(input.description) : null) ??
    /^(\w+)/.exec(input.description);
  const word = match?.[1].toLowerCase() ?? "";
  const count = /^\d+$/.test(word) ? Number(word) : NUMBER_WORDS.indexOf(word);
  return count > 0 && count <= MAX_PIECES ? count : undefined;
}

type MainPart = DishPart & { key: string; ghost?: boolean; photo?: Photo; fitted?: boolean };

/** `count` pieces in rows when apart, and in a pile when served. */
function pile(kind: string, count: number, label?: string, ghost = false, photo?: Photo): MainPart[] {
  const { parts, label: name, aspect, width: largest } = PIECES[kind];
  let best = { columns: 1, width: 0 };
  for (let columns = 1; columns <= 6; columns++) {
    const width = Math.min(largest, 78 / columns, (84 / Math.ceil(count / columns) / aspect) * 0.92);
    // On a tie the wider block is nearer to a square.
    if (width >= best.width) best = { columns, width };
  }
  const { columns, width } = best;
  const rows = Math.ceil(count / columns);
  const across = Math.min(78 / columns, width * 1.15);
  const down = Math.min(84 / rows, width * aspect * 1.6);
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const inRow = Math.min(columns, count - row * columns);
    const column = index % columns;
    const sway = index % 2 === 0 ? -1 : 1;
    const x = 50 + (column - (inRow - 1) / 2) * across + (columns === 1 ? sway * 4 : 0);
    const y = 50 + (row - (rows - 1) / 2) * down;
    return {
      key: `${kind}-${index}`,
      part: parts[index % parts.length],
      label: index === 0 ? (label ?? `${count} ${name}`) : undefined,
      at: [50 + (x - 50) * 0.6, 50 + (y - 50) * 0.5] as const,
      open: [x, y] as const,
      width,
      rotate: sway * (6 + (index % 3) * 3),
      ghost,
      photo,
    };
  });
}

/** How a chosen protein looks inside a wrap or bowl. */
function proteinParts(slot: DishPart, option: Choice, key: string): MainPart[] {
  const kind = PIECES_OF[option.art] ?? option.art;
  const pieces = PIECES[kind];
  const base = { at: slot.at, open: slot.open, key };
  if (!pieces || option.photo) {
    return [{ ...slot, ...base, part: mainPart(option.art), photo: option.photo, label: option.label }];
  }
  const size = pieces.aspect > 0.8 ? 0.46 : 0.72;
  return [[-0.24, -0.09], [0.24, -0.05], [0, 0.12]].map(([dx, dy], index) => ({
    ...slot,
    key: `${key}-${index}`,
    part: pieces.parts[index % pieces.parts.length],
    label: index === 1 ? option.label : undefined,
    at: [slot.at[0] + dx * slot.width, slot.at[1] + dy * slot.width] as const,
    open: [slot.open[0] + dx * slot.width, slot.open[1] + dy * slot.width] as const,
    width: slot.width * size,
    rotate: [-14, 10, -4][index],
  }));
}

/** Something served beside the main item. Offsets and widths are per height. */
type Extra = {
  key: string;
  label: string;
  ghost?: boolean;
  parts: { part: string; photo?: Photo; x?: number; y?: number; width: number }[];
};

function sideParts(art: string): Extra["parts"] {
  const cup = (fries: string, ...top: Extra["parts"]) => [
    { part: "cup-back", y: 0.2, width: 0.62 },
    { part: fries, y: -0.14, width: 0.8 },
    { part: "cup-front", y: 0.24, width: 0.62 },
    ...top,
  ];
  const bowl = (...content: Extra["parts"]) => [{ part: "bowl", y: 0.16, width: 1.05 }, ...content];
  switch (art) {
    case "plain-fries":
      return cup("fries-plain");
    case "cheesy-fries":
      return cup("fries-plain", { part: "cheese", y: -0.2, width: 0.6 });
    case "beans-and-rice":
      return bowl({ part: "rice", y: -0.02, width: 0.86 }, { part: "beans", y: -0.16, width: 0.56 });
    case "mash-potato":
      return bowl({ part: "mash", y: -0.04, width: 0.86 });
    case "classic-rice":
      return bowl({ part: "rice", y: -0.02, width: 0.86 });
    case "cajun-fries":
      return cup("fries-cajun");
    default:
      return [{ part: mainPart(art), width: 0.9 }];
  }
}

const dip = (art: string): Extra["parts"] => [{ part: art.startsWith("sauce-") ? art : "sauce-ranch", y: 0.06, width: 0.95 }];

/** The approved photo of a choice, or its drawing. */
function picture(option: Choice, drawing: Extra["parts"]): Extra["parts"] {
  return option.photo ? [{ part: mainPart(option.art), photo: option.photo, width: 0.95 }] : drawing;
}

/** What the description says comes with the item without a choice. */
function includedExtras(description: string, isMeal: boolean): Extra[] {
  const [own, added = ""] = description.split(/(?:combo|meal) adds/i);
  const extras: Extra[] = [];
  if (/white and creamy chipotle sauce/i.test(own)) {
    extras.push(
      { key: "white-sauce", label: "White sauce", parts: dip("sauce-ranch") },
      { key: "chipotle-sauce", label: "Creamy chipotle", parts: dip("sauce-chipotle") },
    );
  }
  const bread = (text: string, key: string) => {
    const kind = /half (gyro|flat) bread/i.exec(text)?.[1].toLowerCase();
    if (kind) extras.push({ key, label: `Half ${kind} bread`, parts: [{ part: "flatbread", y: 0.1, width: 1.05 }] });
  };
  bread(own, "bread");
  if (isMeal) {
    bread(added, "meal-bread");
    if (/biscuit/i.test(description)) {
      const count = /(\d+) biscuits/i.exec(description)?.[1];
      extras.push({ key: "biscuit", label: count ? `${count} biscuits` : "Biscuit", parts: [{ part: "biscuit", y: 0.08, width: 1 }] });
    }
  }
  return extras;
}

/** The answer to one question; `chosen` holds only what can be shown. */
type Answer = { group: DishChoiceGroup; chosen: Choice[]; answered: boolean };
type FixedLayer = Extract<DishLayer, { drawing: string | null }>;

const isFixed = (layer: DishLayer): layer is FixedLayer => layer.optionGroup === undefined;

/** Titles are compared like the names of choices in the CMS. */
const titleKey = (title: string) => title.trim().split(/\s+/).join(" ").toLowerCase();

const MAX_CHOSEN_LAYERS = 3;

/** The layers staff put in order, with what the customer chose in its place. */
function arrangedParts(
  { style, layers }: Arrangement,
  answers: ReadonlyMap<string, Answer>,
  photographed: boolean,
  shown: (option: Choice) => Choice[],
): { main: MainPart[]; zoom: number } {
  const spreads = style === "stack" && !photographed;
  const look = (option: Choice, heading: string) =>
    spreads && kindOf(option, heading) === "sauce" ? sauceLayer(shortLabel(option.label)) : mainPart(option.art);

  const parts = layers.flatMap((layer, index): (Pick<MainPart, "key" | "part" | "photo" | "label" | "ghost"> & Pick<DishLayer, "size">)[] => {
    const { size, label } = layer;
    if (layer.place === "side") return [];
    if (isFixed(layer)) {
      const drawing = layer.drawing ?? "";
      const part = spreads && drawing.startsWith("sauce-") ? sauceLayer(label) : mainPart(drawing);
      return [{ key: `layer-${index}`, part, photo: photographed ? layer.photo : undefined, label: drawing in vesselDrawings ? undefined : label, size }];
    }
    const answer = answers.get(titleKey(layer.optionGroup));
    if (!answer) return [];
    const { group, chosen, answered } = answer;
    const [example] = group.options.flatMap(shown);
    if (!answered) {
      if (!group.required || !example) return [];
      return [{ key: `layer-${index}-open`, part: look(example, group.heading), label: label || openLabel(group.heading), ghost: true, size }];
    }
    return chosen.slice(0, MAX_CHOSEN_LAYERS).map((option) => ({
      key: `layer-${index}-${option.id}`,
      part: look(option, group.heading),
      photo: option.photo,
      label: shortLabel(option.label),
      size,
    }));
  });
  // Only what is shown takes up room.
  const present = photographed ? parts.filter((part) => part.photo) : parts;
  const { zoom, placed } = (style === "bowl" ? arrangeBowl : arrangeStack)(
    present.map(({ part, photo, size }) => {
      const largest = photo?.files.at(-1);
      return { size, aspect: largest ? largest.height / largest.width : (drawingAspect[part] ?? 0.5) };
    }),
  );
  return { zoom, main: present.map((part, index) => ({ ...part, ...placed[index], fitted: true })) };
}

/** Free places above a wrap or bowl for added toppings. */
const TOPPING_PLACES = [[34, 14], [67, 12], [50, 20]] as const;

export function composeDish(input: LiveDishInput): LiveDish {
  const dish = getDish(input.art);
  const asIs = (): MainPart[] =>
    dish.parts.map((part, index) => {
      const known = part.label && !part.slot ? recipeFor(part.part, input.recipe) : undefined;
      return { ...part, key: `${input.art}-${index}`, label: known?.label ?? part.label };
    });

  const piecesKind = PIECES_OF[input.art] ?? input.art;
  const count = countPieces(input);
  const inPieces = input.art !== "family-meal" && piecesKind in PIECES && count !== undefined;
  const { arrangement } = input;
  const fixedLayers = arrangement?.layers.filter(isFixed) ?? [];
  const allPhotos = fixedLayers.every((layer) => layer.photo);
  // With a layer nobody can see yet, the dish is shown finished, as it was drawn before.
  const arranged =
    arrangement && arrangement.style !== "none" && (allPhotos || fixedLayers.every((layer) => layer.drawing))
      ? arrangement
      : undefined;
  const always = inPieces
    ? PIECES[piecesKind].parts
    : dish.parts.filter((part) => !part.slot && part.label !== "Your sauce").map((part) => part.part);
  const photographed = arranged
    ? fixedLayers.length > 0 && allPhotos
    : always.length > 0 && always.every((part) => recipeFor(part, input.recipe)?.photo);
  const finish = (placed: Placement): LiveDish => {
    const comesApart = placed.comesApart && (!arrangement || arranged !== undefined);
    if (!photographed) return { ...placed, comesApart, look: "drawings" };
    return { ...inPhotos(placed, arranged ? undefined : input.recipe), comesApart };
  };

  // No size yet: the finished dish from the menu.
  if (!arranged && input.needsVariant && !input.variantName) return finish(place(asIs(), [], dish.zoom));

  /** A choice that can be shown in the same way as the dish. */
  const shown = (option: Choice): Choice[] => {
    if (photographed) return option.photo ? [option] : [];
    return option.plain || option.drawn === false ? [] : [{ ...option, photo: undefined }];
  };

  const sauces: Answer[] = [];
  const proteins: typeof sauces = [];
  const sides: typeof sauces = [];
  const drinks: typeof sauces = [];
  const toppings: Choice[] = [];
  /** Answers with a place in an arranged dish, and those served next to it. */
  const inside = new Map<string, Answer>();
  const beside: Answer[] = [];
  const slots = new Set(arranged?.layers.flatMap((layer) => (isFixed(layer) || layer.place === "side" ? [] : [titleKey(layer.optionGroup)])));
  for (const group of input.groups) {
    const kind = group.options.map((option) => kindOf(option, group.heading)).find(Boolean);
    const ids = input.selections[group.id] ?? [];
    const chosen = group.options.filter((option) => ids.includes(option.id));
    // What cannot be shown is left out, but the question has been answered.
    const entry = { group, chosen: chosen.flatMap(shown), answered: chosen.length > 0 };
    // A sauce is spread only inside a drawn stack; otherwise its cup is beside the dish.
    const spread = kind !== "sauce" || (arranged?.style === "stack" && !photographed);
    if (spread && slots.has(titleKey(group.heading))) inside.set(titleKey(group.heading), entry);
    else if (kind === "sauce") sauces.push(entry);
    else if (arranged && (kind === "protein" || kind === "topping")) beside.push(entry);
    else if (kind === "protein") proteins.push(entry);
    else if (kind === "side") sides.push(entry);
    else if (kind === "drink") drinks.push(entry);
    else if (kind === "topping") toppings.push(...entry.chosen);
  }

  const extras: Extra[] = [];
  let main: MainPart[];
  let { zoom } = dish;
  if (arranged) {
    ({ main, zoom } = arrangedParts(arranged, inside, photographed, shown));
    arranged.layers.forEach((layer, index) => {
      if (layer.place !== "side" || !isFixed(layer)) return;
      const parts = layer.photo && photographed ? [{ part: "", photo: layer.photo, width: 0.95 }] : sideParts(layer.drawing ?? "");
      extras.push({ key: `side-${index}`, label: layer.label, parts });
    });
  } else if (input.art === "family-meal") {
    const protein = proteins.shift();
    const chosen = protein?.chosen[0];
    const chosenKind = chosen ? (PIECES_OF[chosen.art] ?? chosen.art) : "";
    const kind = chosenKind in PIECES ? chosenKind : "whole-wings";
    main = pile(kind, count ?? 8, chosen || !protein ? undefined : openLabel(protein.group.heading), !chosen, chosen?.photo);
  } else if (inPieces) {
    main = pile(piecesKind, count);
    // Its own sauce, which is not a choice.
    for (const { part, label } of dish.parts) {
      if (label && label !== "Your sauce" && part.startsWith("sauce-")) {
        extras.push({ key: part, label, parts: dip(part) });
      }
    }
  } else {
    main = asIs()
      // A faded sauce cup next to the main item takes the place of this one.
      .filter((part) => part.label !== "Your sauce")
      .flatMap((part): MainPart[] => {
        // A photo of a sauce shows its cup, which belongs beside the dish.
        if (photographed && part.slot === "sauce") return [];
        const filled = part.slot === "sauce" ? sauces : part.slot === "protein" ? proteins : part.slot === "drink" ? drinks : undefined;
        const entry = filled?.shift();
        if (!entry) return [part];
        const [option] = entry.chosen;
        const key = `${entry.group.id}-${option?.id ?? "open"}`;
        if (!option && entry.answered) return [];
        if (!option) return [{ ...part, key, label: openLabel(entry.group.heading), ghost: true }];
        if (part.slot === "protein") return proteinParts(part, option, key);
        const label = shortLabel(option.label);
        return part.slot === "sauce"
          ? [{ ...part, key, part: sauceLayer(label), label }]
          : [{ ...part, key, part: option.art.replace("soda", part.part), photo: option.photo, label }];
      });
  }
  toppings.slice(0, TOPPING_PLACES.length).forEach((option, index) => {
    const at = [50 + (index % 2 ? 8 : -6), 44] as const;
    main.push({ key: `topping-${option.id}`, part: mainPart(option.art), photo: option.photo, label: option.label, at, open: TOPPING_PLACES[index], width: 34 });
  });

  const add = (entries: typeof sauces, parts: (option: Choice) => Extra["parts"]) => {
    for (const { group, chosen, answered } of entries) {
      for (const option of chosen) {
        extras.push({ key: `${group.id}-${option.id}`, label: shortLabel(option.label), parts: parts(option) });
      }
      const example = group.options.flatMap(shown)[0];
      if (!answered && group.required && example) {
        extras.push({ key: `${group.id}-open`, label: openLabel(group.heading), ghost: true, parts: parts(example) });
      }
    }
  };
  add(sauces, (option) => picture(option, dip(option.art)));
  add(sides, (option) => picture(option, sideParts(option.art)));
  add(drinks, (option) => picture(option, [{ part: mainPart(option.art), width: 0.5 }]));
  add(beside, (option) => picture(option, [{ part: mainPart(option.art), width: 0.95 }]));
  // In an arranged dish, staff say themselves what comes with it.
  if (!arranged) extras.push(...includedExtras(input.description, sides.length > 0));

  return finish(place(main, extras, zoom));
}

function recipeFor(part: string, recipe: readonly RecipeArt[] = []): RecipeArt | undefined {
  return recipe.find(({ drawing }) => partsOf(drawing).includes(part));
}

type Placement = Omit<LiveDish, "look">;

/** Puts photos in place of drawings and leaves out what has none. A tall photo keeps to the same space. */
function inPhotos(dish: Placement, recipe?: readonly RecipeArt[]): LiveDish {
  return {
    ...dish,
    look: "photos",
    parts: dish.parts.flatMap((part) => {
      const photo = part.photo ?? recipeFor(part.part, recipe)?.photo;
      const largest = photo?.files.at(-1);
      if (!largest || part.ghost) return [];
      const narrow = part.fitted ? 1 : Math.min(1, largest.width / largest.height);
      return [{ ...part, photo, width: part.width * narrow }];
    }),
  };
}

/** Puts the main item and the extras into a tall and a wide frame. */
function place(main: MainPart[], extras: Extra[], zoom = 1): Placement {
  const total = extras.length;
  const rows = total === 0 ? 0 : total <= 4 ? 1 : 2;
  const tall = [
    { y: 50, scale: 0.8, height: 0 },
    { y: 36, scale: 0.7, height: 19 },
    { y: 28, scale: 0.53, height: 14 },
  ][rows];
  const columns = total <= 2 ? 1 : total <= 4 ? 2 : 3;
  const wideRows = Math.ceil(total / columns);
  const wide = [{ x: 50, scale: 1 }, { x: 20, scale: 0.92 }, { x: 14, scale: 0.92 }, { x: 9, scale: 0.84 }][total === 0 ? 0 : columns];
  const wideHeight = columns === 3 ? (wideRows > 2 ? 20 : 22) : 29;

  const parts: LivePart[] = main.map((part, index) => {
    const onLeft = part.open[0] < 50 || (part.open[0] === 50 && index % 2 === 1);
    const spot = (from: readonly [number, number], x: number, y: number, scale: number): Place => ({
      x: x + (from[0] - 50) * scale,
      y: y + (from[1] - 50) * scale,
      scale,
    });
    return {
      key: part.key,
      part: part.part,
      photo: part.photo,
      fitted: part.fitted,
      width: part.width,
      rotate: part.rotate ?? 0,
      opacity: part.opacity,
      label: part.label,
      labelAt: onLeft ? "left" : "right",
      drop: 0,
      ghost: part.ghost ?? false,
      at: spot(part.at, 50, tall.y, tall.scale * zoom),
      open: spot(part.open, 50, tall.y, tall.scale),
      wideAt: spot(part.at, wide.x, 50, wide.scale * zoom),
      wideOpen: spot(part.open, wide.x, 50, wide.scale),
    };
  });

  const perRow = Math.ceil(total / Math.max(rows, 1));
  extras.forEach((extra, index) => {
    const row = Math.floor(index / perRow);
    const inRow = Math.min(perRow, total - row * perRow);
    const x = 50 + ((index % perRow) - (inRow - 1) / 2) * Math.min(28, 100 / inRow);
    const y = rows === 1 ? 78 : 61 + row * 22;
    const wideRow = Math.floor(index / columns);
    const wideX = [106, 107, 110][columns - 1] + ((index % columns) - (columns - 1) / 2) * (columns === 2 ? 34 : 24);
    const wideY = wideRows > 2 ? 19 + wideRow * (60 / (wideRows - 1)) : ((wideRow + 0.5) / wideRows) * 100 - 2;
    // The last part is in front, so its label is never covered.
    extra.parts.forEach((part, layer) => {
      const spot = (cx: number, cy: number, height: number): Place => ({
        x: cx + (part.x ?? 0) * height,
        y: cy + (part.y ?? 0) * height,
        scale: height / 100,
      });
      const small = spot(x, y, tall.height);
      const large = spot(wideX, wideY, wideHeight);
      parts.push({
        key: `${extra.key}/${layer}`,
        part: part.part,
        photo: part.photo,
        width: part.width * 100,
        rotate: 0,
        label: layer === extra.parts.length - 1 ? extra.label : undefined,
        labelAt: "below",
        drop: 54 - (part.y ?? 0) * 100,
        ghost: extra.ghost ?? false,
        at: small,
        open: small,
        wideAt: large,
        wideOpen: large,
      });
    });
  });

  return {
    parts,
    comesApart: main.some((part) => part.at[0] !== part.open[0] || part.at[1] !== part.open[1]),
  };
}

