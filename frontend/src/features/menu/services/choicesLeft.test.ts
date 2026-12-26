import { expect, it } from "vitest";
import { choicesLeftText } from "./choicesLeft";

it.each([
  [1, 2, 2, "1 more to choose"],
  [2, 2, 2, "All 2 chosen"],
  [1, 1, 3, "1 chosen, 2 left"],
  [2, 0, 3, "2 chosen, 1 left"],
])("%i of %i to %i", (chosen, min, max, text) => {
  expect(choicesLeftText(chosen, min, max)).toBe(text);
});
