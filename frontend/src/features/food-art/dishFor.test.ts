import { expect, test } from "vitest";
import { choiceDrawing, dishFor, getDish } from "./dishFor";
import { mainPart } from "./ingredientArt";

test("finds a drawing by name", () => {
  expect(dishFor("Spicy Chicken Sandwich")).toBe("chicken-sandwich");
  expect(dishFor("No ice")).toBeUndefined();
});

test("a bowl can be drawn by itself, and does not stand for its contents", () => {
  expect(getDish("bowl").parts.map(({ part }) => part)).toEqual(["bowl"]);
  expect(mainPart("classic-rice")).toBe("rice");
});

test("leaving something out has no drawing", () => {
  expect(choiceDrawing("Ranch")).toBe("sauce-ranch");
  expect(choiceDrawing("No ranch")).toBeUndefined();
  expect(choiceDrawing("Without cheese fries")).toBeUndefined();
  expect(choiceDrawing("Extra crispy")).toBeUndefined();
});
