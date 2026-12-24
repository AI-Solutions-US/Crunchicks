/**
 * Places the layers of a dish that staff put in order, so nobody has to position
 * them by hand. All numbers are percent of a square stage; see `dishes.ts`. The
 * rules follow the dishes that were placed by hand.
 */

export type LayerSize = "small" | "normal" | "large";
/** `aspect` is height divided by width. */
export type LayerShape = { aspect: number; size: LayerSize };
export type Placed = { at: readonly [x: number, y: number]; open: readonly [x: number, y: number]; width: number };
export type Arranged = {
  /** Enlarges the finished dish, which needs less room than its parts. */
  zoom: number;
  placed: Placed[];
};

const WIDTH: Record<LayerSize, number> = { small: 38, normal: 48, large: 60 };
/** Average height above which layers are too tall to stack. */
const MAX_MEAN = 40;
/** Room kept between the finished dish and the frame. */
const MARGIN = 4;

/** Layers on top of each other, from the bottom to the top. */
export function arrangeStack(layers: readonly LayerShape[]): Arranged {
  const count = layers.length;
  if (count === 0) return { zoom: 1, placed: [] };
  let widths = layers.map((layer) => WIDTH[layer.size]);
  let mean = layers.reduce((sum, layer, index) => sum + widths[index] * layer.aspect, 0) / count;

  // Apart, neighbours may overlap by almost half; more than that and all shrink.
  const wanted = Math.min(mean, MAX_MEAN);
  const step = count > 1 ? Math.min(20, (96 - wanted) / (count - 1)) : 0;
  const shrink = Math.min(wanted / mean, count > 1 ? step / (0.55 * mean) : 1);
  widths = widths.map((width) => width * shrink);
  mean *= shrink;

  const rise = 0.23 * mean;
  const height = (index: number, distance: number) => 50 - (index - (count - 1) / 2) * distance;
  return fit(
    layers,
    layers.map((_, index) => ({ at: [50, height(index, rise)], open: [50, height(index, step)], width: widths[index] })),
    1.5,
  );
}

const IN_BOWL: Record<LayerSize, number> = { small: 0.75, normal: 1, large: 1.2 };

/** The first layer is the bowl, the second its base, such as rice; the rest lies on top. */
export function arrangeBowl(layers: readonly LayerShape[]): Arranged {
  const rows = Math.ceil((layers.length - 2) / 2);
  const shrink = rows > 2 ? 2 / rows : 1;
  return fit(
    layers,
    layers.map(({ size }, index): Placed => {
      if (index === 0) return { at: [50, 65], open: [50, 80], width: 62 };
      if (index === 1) return { at: [50, 57], open: [50, 64], width: 52 * IN_BOWL[size] };
      const row = Math.floor((index - 2) / 2);
      // The last of an odd number is alone in its row.
      const alone = index === layers.length - 1 && index % 2 === 0;
      const side = alone ? 0 : index % 2 === 0 ? -1 : 1;
      return {
        at: [50 + side * 11, 49 - row * 5 * shrink],
        open: [50 + side * 19, rows === 1 ? 34 : 40 - (row * 26) / (rows - 1)],
        width: 34 * IN_BOWL[size] * shrink,
      };
    }),
    1.35,
  );
}

/** Shrinks layers that would leave the frame, and enlarges the finished dish to fill it. */
function fit(layers: readonly LayerShape[], placed: Placed[], maxZoom: number): Arranged {
  let shrink = 1;
  placed.forEach(({ open, width }, index) => {
    shrink = Math.min(shrink, (2 * Math.min(open[1], 100 - open[1])) / (width * layers[index].aspect));
  });
  const fitted = placed.map((layer) => ({ ...layer, width: layer.width * shrink }));
  const reach = fitted.map(({ at, width }, index) =>
    Math.max(Math.abs(at[1] - 50) + (width * layers[index].aspect) / 2, Math.abs(at[0] - 50) + width / 2),
  );
  return { zoom: Math.min(maxZoom, (50 - MARGIN) / Math.max(...reach, 1)), placed: fitted };
}
