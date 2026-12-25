import type { DishId } from "./dishes";

/**
 * Dishes with a photo in `public/food/dishes`, all taken from the owner's menu
 * boards. The others are not pictured there, so they keep their drawing:
 * Cheesy Fries, Beignets, and the vanilla, strawberry, and cookies shakes.
 */
const photographed = [
  "beans-and-rice", "cajun-fries", "can", "cheesecake", "chicken-sandwich", "chocolate-shake", "classic-rice", "combo",
  "crunchicks-platter", "dubai-cup", "falafel", "family-meal", "fish-sandwich", "flat-bread", "funnel-cake", "haddock",
  "kids-nuggets", "kids-tenders", "kids-wings", "loaded-fries", "mango-smoothie", "mash-potato", "nuggets",
  "orange-smoothie", "party-wings", "pita-bread", "plain-fries", "rice-platter", "shawarma", "shrimp", "soda",
  "strawberry-smoothie", "tenders", "water", "whole-wings",
] as const satisfies readonly DishId[];

const known: ReadonlySet<string> = new Set(photographed);

export function hasDishPhoto(id: string): boolean {
  return known.has(id);
}
