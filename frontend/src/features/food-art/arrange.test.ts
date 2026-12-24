import { describe, expect, test } from "vitest";
import { arrangeBowl, arrangeStack, type Arranged, type LayerShape } from "./arrange";
import { dishes } from "./dishes";
import { drawingAspect } from "./drawingSizes";

const layers = (count: number, aspect = 0.5): LayerShape[] => Array.from({ length: count }, () => ({ aspect, size: "normal" }));

/** Top and bottom edges of every layer; `scale` enlarges around the centre. */
function edges({ placed }: Arranged, shapes: LayerShape[], view: "at" | "open", scale = 1): number[] {
  return placed.flatMap((layer, index) => {
    const half = (layer.width * shapes[index].aspect) / 2;
    return [layer[view][1] - half, layer[view][1] + half].map((edge) => 50 + (edge - 50) * scale);
  });
}

test("is close to the sandwich that was placed by hand", () => {
  const { parts } = dishes["chicken-sandwich"];
  const arranged = arrangeStack(
    parts.map(({ part }) => ({ aspect: drawingAspect[part], size: part === "pickles" ? "small" : "normal" })),
  );
  parts.forEach((part, index) => {
    expect(Math.abs(arranged.placed[index].at[1] - part.at[1]), part.part).toBeLessThanOrEqual(7);
    expect(Math.abs(arranged.placed[index].open[1] - part.open[1]), part.part).toBeLessThanOrEqual(7);
  });
});

test.each([2, 6, 10, 30])("%i layers stay in order", (count) => {
  const { placed } = arrangeStack(layers(count));
  for (let index = 1; index < count; index++) {
    expect(placed[index].at[1]).toBeLessThan(placed[index - 1].at[1]);
    expect(placed[index].open[1]).toBeLessThan(placed[index - 1].open[1]);
  }
});

describe.each([["stack", arrangeStack], ["bowl", arrangeBowl]])("a %s", (_, arrange) => {
  test.each([1, 2, 3, 6, 10, 30])("of %i layers stays in the frame", (count) => {
    for (const aspect of [0.1, 0.5, 1, 3]) {
      const shapes = layers(count, aspect);
      // One tall layer among flat ones, too.
      for (const mixed of [shapes, shapes.map((shape, index) => (index === count - 1 ? { ...shape, aspect: 3 } : shape))]) {
        const arranged = arrange(mixed);
        for (const edge of [...edges(arranged, mixed, "open"), ...edges(arranged, mixed, "at", arranged.zoom)]) {
          expect(edge).toBeGreaterThanOrEqual(0);
          expect(edge).toBeLessThanOrEqual(100);
        }
      }
    }
  });
});

test("many layers get smaller", () => {
  expect(arrangeStack(layers(10)).placed[0].width).toBeLessThan(arrangeStack(layers(6)).placed[0].width);
});

test("sizes are kept in proportion", () => {
  const { placed } = arrangeStack([{ aspect: 0.5, size: "large" }, { aspect: 0.5, size: "small" }]);
  expect(placed[0].width).toBeGreaterThan(placed[1].width);
});

test("what is in a bowl is above it when taken apart", () => {
  const { placed } = arrangeBowl(layers(8));
  for (const layer of placed.slice(1)) expect(layer.open[1]).toBeLessThan(placed[0].open[1]);
});
