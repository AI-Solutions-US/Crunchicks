# Food pictures

Most pictures in `frontend/public/food` are cut from the owner's menu boards
(received 2026-12-10, used on the site at the owner's request of 2026-12-26):

- `dishes/*.webp`: finished dishes, listed in `dishPhotos.ts`. The family meals,
  kids' meals, combo, and Beans and Rice are put together from several board
  pictures.
- Parts such as `tender.webp` or `bun-top.webp`, for the exploded view.

They were enlarged with Real-ESRGAN and cut out by hand. Corners hidden behind a
neighbouring dish or a ribbon were filled in. Cans and the water bottle were
enlarged without AI, which garbles small print. A photo uploaded in the CMS
always takes the place of these pictures.

The boards do not show Cheesy Fries, Beignets, or the vanilla, strawberry, and
cookies milkshakes, nor some ingredients (feta, onion, cheese, sauce layers).
Those are original 3D renders made with the files in this folder. Do not
replace a rendered part with one that is on the boards by running all of
`parts.txt`.

After replacing a file, raise `VERSION` in `foodFile.ts`, because browsers keep
pictures for a week, and update `drawingSizes.ts`.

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
