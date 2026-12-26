import { expect, test } from "vitest";
import { cutOut, frame, type Pixels } from "./cutOut";

type Colour = [number, number, number];
const BLUE: Colour = [8, 12, 245];
const LETTUCE: Colour = [90, 160, 60];
const WHITE: Colour = [250, 250, 250];

function picture(size: number, colourAt: (x: number, y: number) => Colour): Pixels {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) data.set([...colourAt(x, y), 255], (y * size + x) * 4);
  }
  return { data, width: size, height: size };
}

const inside = (x: number, y: number) => x >= 10 && x < 30 && y >= 15 && y < 25;
const pixel = ({ data, width }: Pixels, x: number, y: number) => [...data.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];

test.each([["lettuce", LETTUCE], ["white sauce", WHITE], ["dark grill marks", [30, 22, 18] as Colour]])(
  "keeps %s and removes the blue around it",
  (_, colour) => {
    const pixels = picture(40, (x, y) => (inside(x, y) ? colour : BLUE));
    expect(cutOut(pixels)).toEqual({ x: 10, y: 15, width: 20, height: 10 });
    expect(pixel(pixels, 20, 20)).toEqual([...colour, 255]);
    expect(pixel(pixels, 2, 2)[3]).toBe(0);
  },
);

// Half red and half blue is purple, which must not become the edge of a tomato.
test.each([["lettuce", LETTUCE], ["tomato", [205, 60, 45] as Colour], ["white sauce", WHITE]])(
  "gives a soft edge of %s its own colour",
  (_, colour) => {
    const half = colour.map((value, channel) => (value + BLUE[channel]) / 2) as Colour;
    const large = (x: number, y: number) => x >= 10 && x < 34 && y >= 10 && y < 34;
    const pixels = picture(44, (x, y) => (large(x, y) ? (x === 10 ? half : colour) : BLUE));
    cutOut(pixels);
    const [red, green, blue, alpha] = pixel(pixels, 10, 20);
    expect(Math.abs(alpha - 128)).toBeLessThan(6);
    [red, green, blue].forEach((value, channel) => expect(Math.abs(value - colour[channel])).toBeLessThan(6));
  },
);

test("does not touch a picture with another background", () => {
  const pixels = picture(40, (x, y) => (inside(x, y) ? LETTUCE : WHITE));
  const before = [...pixels.data];
  expect(cutOut(pixels)).toBeNull();
  expect([...pixels.data]).toEqual(before);
});

test("finds nothing in an empty picture", () => {
  expect(cutOut(picture(40, () => BLUE))).toBeNull();
});

test("frames the food with room around it", () => {
  expect(frame({ x: 100, y: 200, width: 800, height: 100 }, 300)).toEqual({ x: 76, y: 100, width: 848, height: 300 });
});
