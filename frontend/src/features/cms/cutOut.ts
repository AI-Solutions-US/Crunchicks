/**
 * Removes the plain blue background that new ingredient pictures are made on,
 * so that the layers of a dish can overlap. Blue is the one colour food does
 * not have; a photo with another background is not touched.
 */

export type Pixels = { data: Uint8ClampedArray; width: number; height: number };
export type Box = { x: number; y: number; width: number; height: number };

/** How blue a pixel is, beyond what grey or any food colour is. */
const blueness = (data: ArrayLike<number>, at: number) => data[at + 2] - Math.max(data[at], data[at + 1]);

const MIN_BLUENESS = 70;
/** Below this share of the background's blue, a pixel is food; above the other, background. */
const FOOD = 0.12;
const BACKGROUND = 0.82;

function median(values: number[]): number {
  return [...values].sort((left, right) => left - right)[values.length >> 1];
}

/** The colour along the border, or null when most of the border is not blue. */
function backgroundColour({ data, width, height }: Pixels): [number, number, number] | null {
  const border: number[] = [];
  const step = Math.max(1, Math.floor(Math.min(width, height) / 36));
  for (let x = 0; x < width; x += step) border.push(x * 4, ((height - 1) * width + x) * 4);
  for (let y = 0; y < height; y += step) border.push(y * width * 4, (y * width + width - 1) * 4);
  const blue = border.filter((at) => blueness(data, at) >= MIN_BLUENESS);
  if (blue.length < border.length * 0.8) return null;
  return [0, 1, 2].map((channel) => median(blue.map((at) => data[at + channel]))) as [number, number, number];
}

/**
 * The pixels near the background, from the outside in: `rings[0]` touches it.
 * An edge is a mix of food and background, and wider in a soft picture.
 */
function edgeRings(shares: Float32Array, { width, height }: Pixels): { rings: number[][]; ringOf: Uint8Array } {
  const depth = Math.max(4, Math.round(Math.min(width, height) / 36));
  const inside = depth + 1;
  const ringOf = new Uint8Array(shares.length).fill(inside);
  let front: number[] = [];
  shares.forEach((share, index) => {
    if (share < BACKGROUND) return;
    ringOf[index] = 0;
    front.push(index);
  });
  const rings: number[][] = [];
  for (let ring = 1; ring <= depth; ring++) {
    const next: number[] = [];
    for (const index of front) {
      for (const other of beside(index, width, height)) {
        if (ringOf[other] !== inside) continue;
        ringOf[other] = ring;
        next.push(other);
      }
    }
    rings.push(next);
    front = next;
  }
  return { rings, ringOf };
}

function beside(index: number, width: number, height: number): number[] {
  const x = index % width;
  const found: number[] = [];
  if (x > 0) found.push(index - 1);
  if (x < width - 1) found.push(index + 1);
  if (index >= width) found.push(index - width);
  if (index < width * (height - 1)) found.push(index + width);
  return found;
}

/** Every pixel up to two steps away. */
function around(index: number, width: number, height: number): number[] {
  const x = index % width;
  const y = (index - x) / width;
  const found: number[] = [];
  for (let v = Math.max(0, y - 2); v <= Math.min(height - 1, y + 2); v++) {
    for (let u = Math.max(0, x - 2); u <= Math.min(width - 1, x + 2); u++) if (u !== x || v !== y) found.push(v * width + u);
  }
  return found;
}

/**
 * Makes the background see-through in place. Answers with the box around the
 * food, or null when there is no blue background or nothing in front of it.
 */
export function cutOut(pixels: Pixels): Box | null {
  const { data, width, height } = pixels;
  const found = backgroundColour(pixels);
  if (!found) return null;
  const background = found;
  const full = blueness(background, 0);
  const shares = new Float32Array(width * height);
  for (let index = 0; index < shares.length; index++) shares[index] = blueness(data, index * 4) / full;
  const { rings, ringOf } = edgeRings(shares, pixels);

  // The food's own colour at each edge pixel, carried outwards from the solid food.
  const food = Float32Array.from(data);
  const known = new Uint8Array(shares.length);
  for (let index = 0; index < shares.length; index++) known[index] = ringOf[index] > rings.length ? 1 : 0;
  const take = (index: number, from: number[]) => {
    for (let channel = 0; channel < 3; channel++) {
      food[index * 4 + channel] = from.reduce((sum, other) => sum + food[other * 4 + channel], 0) / from.length;
    }
    known[index] = 1;
  };
  for (const ring of [...rings].reverse()) {
    const waiting: number[] = [];
    for (const index of ring) {
      const inner = around(index, width, height).filter((other) => ringOf[other] > ringOf[index] && known[other]);
      if (inner.length > 0) take(index, inner);
      else waiting.push(index);
    }
    for (const index of waiting) {
      const near = around(index, width, height).filter((other) => ringOf[other] === ringOf[index] && known[other]);
      if (near.length > 0) take(index, near);
      // A strand too thin to have an inside is its own best guess.
      else if (shares[index] <= FOOD) known[index] = 1;
    }
  }

  /** How much of an edge pixel is food, compared with the food beside it. */
  function opacity(at: number): number {
    // Dark food has no more blue than the food around it; a mix has.
    if (data[at + 2] <= food[at + 2] + 8 && shares[at / 4] <= FOOD) return 1;
    let along = 0;
    let length = 0;
    let least = 0;
    for (let channel = 0; channel < 3; channel++) {
      const way = food[at + channel] - background[channel];
      const moved = data[at + channel] - background[channel];
      along += moved * way;
      length += way * way;
      // Blue takes red and green away, so a light spot that has them is food.
      if (channel < 2 && way > 30) least = Math.max(least, moved / way);
    }
    return Math.min(1, Math.max(0, least, along / length));
  }

  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let index = 0; index < shares.length; index++) {
    const at = index * 4;
    const edge = ringOf[index] <= rings.length;
    const byBlue = 1 - Math.min(1, Math.max(0, (shares[index] - FOOD) / (BACKGROUND - FOOD)));
    const alpha = ringOf[index] === 0 ? 0 : edge && known[index] ? opacity(at) : byBlue;
    if (alpha <= 0.04) {
      data[at + 3] = 0;
      continue;
    }
    if (alpha < 1) {
      for (let channel = 0; channel < 3; channel++) {
        const own = Math.min(255, Math.max(0, (data[at + channel] - background[channel] * (1 - alpha)) / alpha));
        // The thinner a pixel, the less its own colour can be told.
        data[at + channel] = edge && known[index] ? food[at + channel] + (own - food[at + channel]) * alpha ** 3 : own;
      }
    }
    // Blue light that fell on the food.
    data[at + 2] = Math.min(data[at + 2], Math.max(data[at], data[at + 1]), alpha < 0.98 && edge && known[index] ? food[at + 2] + 12 : 255);
    data[at + 3] = Math.round(alpha * 255);
    if (alpha > 0.5) {
      const x = index % width;
      const y = (index - x) / width;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  return right < left ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/** The part of the picture to keep: the food with a little room, at least `min` on each side. */
export function frame(box: Box, min: number): Box {
  const margin = Math.round(Math.max(box.width, box.height) * 0.03);
  const width = Math.max(min, box.width + margin * 2);
  const height = Math.max(min, box.height + margin * 2);
  return {
    x: Math.round(box.x + (box.width - width) / 2),
    y: Math.round(box.y + (box.height - height) / 2),
    width,
    height,
  };
}
