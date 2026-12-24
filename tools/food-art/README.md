# Food pictures

The pictures in `frontend/public/food` are original 3D renders made with these
files. Nothing is photographed, traced, or taken from another brand. They are
illustrations until real photos replace them (issue #20).

- `parts/*.glsl`: the shape and material of one part, such as a bun or a wing.
- `parts.txt`: one render per line, `file:zoom:angle:settings:outputName`. Only
  the file name is required; settings give one shape several colours.
- `lib.glsl` and `tail.glsl`: shared shapes, light, and camera.
- `render.mjs` writes transparent PNGs; `pack.mjs` trims them and writes WebP.

Dishes are put together from the parts in
`frontend/src/features/food-art/dishes.ts`, and `dishFor.ts` picks a dish by
product name. A new product with a familiar name needs no new picture.

## Render

Needs Node 22, `playwright-core` (`npm install --no-save playwright-core` in
this folder), and a Chromium with a graphics chip:

```bash
export CHROMIUM=/path/to/chromium
mkdir -p out
node render.mjs out 480 120 bun-top lettuce
node pack.mjs out ../../frontend/public/food
```

Render one process at a time. Several at once can reset the graphics driver,
which leaves files missing.
