import { readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { dishes } from "./dishes";
import { hasDishPhoto } from "./dishPhotos";

test("every photo belongs to a dish that uses it", () => {
  const files = readdirSync("public/food/dishes").map((name) => name.replace(".webp", ""));
  expect(files.sort()).toEqual(Object.keys(dishes).filter(hasDishPhoto).sort());
});

test("every part of a dish has a file", () => {
  const files = new Set([
    ...readdirSync("public/food"),
    ...readdirSync("public/food/dishes").map((name) => `dishes/${name}`),
  ]);
  const parts = Object.values(dishes).flatMap((dish) => dish.parts.map(({ part }) => `${part}.webp`));
  expect(parts.filter((part) => !files.has(part))).toEqual([]);
});
