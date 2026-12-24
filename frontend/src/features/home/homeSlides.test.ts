import { expect, test } from "vitest";
import { getDish } from "@/src/features/food-art/dishFor";
import { homeSlides } from "./data/mockHome";
import { staticHomeSlides } from "./data/staticHome";

test.each([["mock", homeSlides], ["static", staticHomeSlides]])("one %s slide is taken apart, a sandwich", (_, slides) => {
  const apart = slides.filter((slide) => slide.exploded);
  expect(apart).toHaveLength(1);
  expect(getDish(apart[0].art)).toBe(getDish("chicken-sandwich"));
});
