import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { drawingAspect } from "./drawingSizes";

/** Width and height from the header of a WebP file. */
function sizeOf(file: Buffer): [number, number] {
  const kind = file.toString("latin1", 12, 16);
  if (kind === "VP8X") return [1 + file.readUIntLE(24, 3), 1 + file.readUIntLE(27, 3)];
  if (kind === "VP8L") {
    const bits = file.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
  }
  return [file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff];
}

test("knows the shape of every drawing in public/food", () => {
  const files = readdirSync("public/food").filter((name) => name.endsWith(".webp"));
  const shapes = Object.fromEntries(
    files.map((name) => {
      const [width, height] = sizeOf(readFileSync(`public/food/${name}`));
      return [name.replace(".webp", ""), Number((height / width).toFixed(2))];
    }),
  );
  expect(drawingAspect).toEqual(shapes);
});
