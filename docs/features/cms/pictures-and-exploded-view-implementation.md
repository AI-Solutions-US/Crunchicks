# Product Pictures, Option Pictures, and Exploded View Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. **Never commit, push, or branch in this repository.** At each checkpoint, stop so the user can review and commit.

**Goal:** Admins add photos while creating products and options, customers see the exploded view only where it helps, and admins can build an exploded view without a developer.

**Architecture:** Product photos and option pictures use APIs that already exist, so that work is in the frontend. The exploded view editor adds one migration and extends the Food Studio recipe. Rules that can go wrong (which picture an option gets, where layers sit) are small pure functions with tests; components only call them.

**Tech Stack:** Next.js 16.5, React 19.3, Tailwind 4, FastAPI, Cloudflare D1 and R2. New: Vitest and dnd-kit.

**Spec:** [`pictures-and-exploded-view-plan.md`](./pictures-and-exploded-view-plan.md)

Status: **Tasks 1 to 12 built, 2026-12-24.** Task 13, the background removal trial, has not started.

## Overview

| Step | What changes | Tasks | Database |
|---|---|---|---|
| 0 | A way to test frontend rules | 1 | No |
| 1 | Photo in *Add product*; real photos in the CMS | 2, 3 | No |
| 2 | Option pictures picked in the options editor | 4, 5, 6 | No |
| 3 | Exploded view only where it belongs | 7, 8 | No |
| 4 | Exploded view editor | 9 to 12 | Migration `0008` |
| 5 | Background removal trial | 13 | No |

Steps 1, 2, and 3 can ship without step 4.

### Libraries

| Need | Choice | Why |
|---|---|---|
| Reorder layers by dragging | `@dnd-kit/react` and `@dnd-kit/helpers`, both **exactly 0.5.4** (MIT) | The version its maintainers recommend for new work. Supports mouse, touch, and keyboard, and allows React 19. It is not at 1.0 yet, so the version is pinned and the Up and Down buttons stay. Only the CMS product page loads it. |
| Test frontend rules | `vitest` 5.1 and `vite` 8.4, development only | The frontend has no tests today. Works with our TypeScript and `@/` imports. Needs `@types/node` 22, which matches the Node version we deploy with. |
| Resize and preview photos | None: our `preparePhoto.ts` | Already makes the 400, 800, and 1600 pixel sizes and keeps transparency. |
| Picture picker window | None: the browser's `<dialog>` | Handles focus and Escape by itself. |
| Exploded view animation | None: our `LiveDish` and CSS | Already works and respects reduced motion. |
| Photo storage | None: the existing R2 upload API | Already checks every file. |
| Remove backgrounds | Nothing yet | Task 13 tests Cloudflare's own feature first. |

`@dnd-kit/sortable` 10 was the alternative. It is stable, but its last release
was in December 2024 and its own site points to the new package.

Checked on 2026-12-24: both sets install in a copy of our lockfile, and a
Vitest test with an `@/` import passes.

### Automatic layout was tried first

The layout rule in Task 10 was run on the real sandwich drawings and compared
with today's hand-placed positions (height in percent, 0 is the top):

| Layer | Finished: today / automatic | Apart: today / automatic |
|---|---|---|
| Bun top | 37 / 36 | 13 / 14 |
| Lettuce | 48 / 42 | 30 / 28 |
| Pickles | 49 / 47 | 45 / 43 |
| Chicken | 55 / 53 | 60 / 57 |
| Sauce | 60 / 58 | 75 / 72 |
| Bun bottom | 65 / 64 | 87 / 86 |

These are numbers only. How it looks is checked in the browser in Task 12.

### Where this differs from the spec

- **"No picture" on an option** removes the linked photo. If the option's name
  matches a built-in drawing ("Ranch"), customers still see that drawing.
- **A product nobody has set up** has no style at all, which is different from
  *Does not open*. That is how today's drawings stay on release day.
- **Sauces in a photographed dish** appear in a cup beside it. A photo of a
  sauce cup between two buns would look wrong. Drawn dishes keep the spread.
- **One approved ingredient photo in a drawn dish** no longer shows inside the
  dish until every fixed layer has a photo. This follows from "never mix". The
  option's own card still shows it.
- **Cards for a new kind of dish** still need a product photo. The exploded view
  editor changes only the product window.

## Global Constraints

- Assumed decisions, as the spec recommends: the product window opens only on request; a brand-new option picture goes live after a preview; no shared option groups.
- "See what's inside" keeps this exact wording.
- A failed photo upload never loses the product.
- A photo that is in use is replaced only after an explicit approval that says how many products it changes.
- Everything works with a keyboard and with reduced motion switched on.
- Mock mode keeps working, and API failures never fall back to mock data.
- No new environment variables. No edits to migrations `0001` to `0007`.
- With npm 12, install with `npx npm@10 install`. npm 12 refuses one package that is already in our lockfile (`EALLOWREMOTE`).
- Frontend commands run in `frontend/`, backend commands in `backend/` with `.venv` active.
- "Frontend checks" means `npm test`, `npm run lint`, and `npm run build`, all exiting 0.

## Review Focus

1. An unreadable or tiny photo in *Add product*: the form says why, keeps what was typed, and can still be saved without a photo (Task 2).
2. An option renamed to a name that already has a picture: the existing picture wins and is not overwritten for other products (Task 4).
3. Options save but linking the pictures fails: the chosen pictures stay on screen, and saving again finishes the job (Task 4).
4. A question is renamed after a layer points to it: customers see the dish without that layer, and the editor warns (Tasks 11 and 12).
5. *Add product* pressed twice on a slow connection: only one product is created (Task 2).

---

## Step 0: tests for the frontend

### Task 1: Vitest

**Files:**
- Modify: `frontend/package.json`, `frontend/package-lock.json`, `.github/workflows/ci.yml`, `docs/development-workflow.md` (section 4)
- Create: `frontend/vitest.config.mts`
- Test: `frontend/src/features/food-art/dishFor.test.ts`

**Interfaces:**
- Produces: `npm test`, which runs `src/**/*.test.ts` in Node, with `@/` imports.

- [ ] **Step 1:** Run `npx npm@10 install -D vitest@5.1.2 vite@8.4.6 @types/node@22`. Add the script `"test": "vitest run"`.
- [ ] **Step 2:** Create the config:

```ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: { include: ["src/**/*.test.ts"] },
});
```

- [ ] **Step 3:** Write a first test for existing behavior:

```ts
test("finds a drawing by name", () => {
  expect(dishFor("Spicy Chicken Sandwich")).toBe("chicken-sandwich");
  expect(dishFor("No ice")).toBeUndefined();
});
```

- [ ] **Step 4:** Add `- run: npm test` after the lint step in the CI `frontend` job, and `npm test` to the "before committing" list.
- [ ] **Step 5:** Run the frontend checks. Expected: 1 test passes, lint and build exit 0.

---

## Step 1: product photos

### Task 2: Photo in *Add product*

**Files:**
- Create: `frontend/src/features/cms/addProduct.ts`, `frontend/src/features/cms/components/PhotoField.tsx`
- Modify: `components/PhotoEditor.tsx`, `components/ProductForm.tsx`, `components/CmsProducts.tsx` (all in `frontend/src/features/cms/`), `frontend/app/cms/(console)/products/[productId]/page.tsx`
- Test: `frontend/src/features/cms/addProduct.test.ts`

**Interfaces:**
- Consumes: `createProduct`, `savePhoto`, `preparePhoto`, `toBase64`, `PreparedPhoto`.
- Produces:

```ts
// addProduct.ts
export type AddedProduct = { productId: string; photo: "none" | "saved" | "failed" };
export function addProduct(
  input: ProductCreateInput,
  photo: PreparedPhoto | null,
  api?: { createProduct: typeof createProduct; savePhoto: typeof savePhoto; encode: typeof toBase64 },
): Promise<AddedProduct>;
/** Keeps a photo that failed to upload while the browser moves to the edit page. */
export function keepUnsavedPhoto(productId: string, photo: PreparedPhoto): void;
export function unsavedPhoto(productId: string): PreparedPhoto | null;
export function forgetUnsavedPhoto(productId: string): void;

// PhotoField.tsx: the drop area, file button, and preview, without saving
export type ChosenPhoto = PreparedPhoto & { preview: string };
export function PhotoField(props: {
  name: string; chosen: ChosenPhoto | null; onChange: (photo: ChosenPhoto | null) => void;
  placeholder: ReactNode; children?: ReactNode;
}): ReactNode;
```

- [ ] **Step 1: Write the failing tests**, with a fake `api`:

```ts
test("adds a product without a photo", …);   // { productId: "p1", photo: "none" }, savePhoto not called
test("saves the photo after the product", …);
// savePhoto called once with ("product", "p1", { altText: "Ranch Wrap", replaces: null, files: ["x"] })
test("keeps the product when the photo fails", …);
// savePhoto rejects → resolves { productId: "p1", photo: "failed" }; unsavedPhoto("p1") is the photo
test("a product that is not created uploads nothing", …); // rejects; savePhoto not called
```

- [ ] **Step 2:** Run `npm test -- addProduct`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement `addProduct.ts`. Unsaved photos live in a module-level `Map`.
- [ ] **Step 4:** Run the test again. Expected: 4 pass.
- [ ] **Step 5:** Move choosing, dropping, and previewing out of `PhotoEditor` into `PhotoField`, and use it in `PhotoEditor`. Its behavior stays the same.
- [ ] **Step 6:** In `ProductForm`, for new products only, show `PhotoField` left of the name (above it on phones) with the text "Optional. Customers see a drawing without one." Add the prop `storageReady: boolean`. When it is false, show the existing R2 message instead. `CmsNewProduct` loads `photosPath` to fill it. Photo errors appear beside the photo and do not block saving.
- [ ] **Step 7:** After saving, go to `?created=1`, or `?created=1&photo=failed`. In the second case the edit page says "Added, but the photo was not saved. Try again below." and `PhotoEditor` starts with `unsavedPhoto(productId)` as its chosen photo, so **Save photo** is the retry. Call `forgetUnsavedPhoto` once it is saved or discarded.
- [ ] **Step 8: Check in the browser** with a local API and database:
  - Add a product with a photo. It shows on the edit page and on `/menu`.
  - Block `PUT …/photos/*` in the browser tools and add another. The product exists, the message shows, and **Save photo** works once unblocked.
  - Choose a text file, then a 100 × 100 image. Each gives a clear message, and the form keeps its text.
  - Double-click *Add product* on a slow connection. One product is created.

### Task 3: Real photos in the CMS lists

**Files:**
- Create: `frontend/src/features/cms/components/ProductPicture.tsx`
- Modify: `components/ProductList.tsx`, `components/ProductForm.tsx`, `components/CmsProducts.tsx`, `components/CmsPhotos.tsx`, `docs/features/cms/frontend/README.md`

**Interfaces:**
- Produces: `ProductPicture({ name, photo, className }: { name: string; photo: CmsPhoto | null; className?: string })`, which shows the photo, or the drawing when there is none or it fails to load.

- [ ] **Step 1:** Create `ProductPicture` and use it in the product list, the top of the edit page, and the Photos page in place of their own versions.
- [ ] **Step 2:** `CmsProducts` loads the photos and passes `photos: CmsPhoto[]` to `ProductList`. Add a checkbox "Without a photo (n)" beside "Show hidden". It combines with the search. `n` leaves out hidden products unless they are shown.
- [ ] **Step 3: Check in the browser:** the list shows photos and drawings, the filter count is right, and the edit page header changes after a photo is saved, without a reload.
- [ ] **Step 4:** Update the README's Photos section. Run the frontend checks.
- [ ] **Checkpoint:** stop for the user to review and commit step 1.

---

## Step 2: option pictures

### Task 4: Rules for which picture an option gets

**Files:**
- Create: `frontend/src/features/cms/optionPictures.ts`
- Test: `frontend/src/features/cms/optionPictures.test.ts`

**Interfaces:**
- Consumes: `optionKey`, `photoOf`, and `usesOf` from `foodStudio.ts`.
- Produces:

```ts
/** A picture chosen in the form. `ingredientId: null` means "no picture". */
export type Pick = { forKey: string; ingredientId: string | null };
export type PictureRow = { name: string; savedName: string | null; pick: Pick | null };
export type Links = ReadonlyMap<string, string>; // optionKey → ingredient ID

export function linksOf(links: OptionLink[]): Links;
export function pictureOf(row: PictureRow, links: Links): string | null;
export function linkChanges(rows: PictureRow[], links: Links): { optionName: string; ingredientId: string | null }[];
export function productsOffering(name: string, products: CatalogProduct[]): number;
/** Where an upload goes, and whether it needs an approval. */
export function uploadTarget(name: string, studio: FoodStudio, products: CatalogProduct[]):
  { ingredient: Ingredient | null; needsApproval: boolean; usedIn: number };
```

`pictureOf` uses the first rule that applies:

1. A pick made for the current name.
2. The saved link of the current name.
3. A pick made before the name was changed.
4. The saved link of the name the option had when the page loaded.
5. No picture.

`linkChanges` returns one entry per different name whose picture differs from
the saved link. When two rows share a name, a pick made for that name wins.

`uploadTarget` returns the ingredient with the same name, if any. It needs
approval when that ingredient has an approved photo or is used anywhere.

- [ ] **Step 1: Write the failing tests:**

```ts
test("a known name shows its picture by itself", …);       // "  RANCH " with ranch linked → "ranch"
test("a renamed option keeps its picture", …);             // saved "Ranch", now "House ranch" → "ranch"; one change for "House ranch"
test("renaming keeps the old name's link", …);             // no change is returned for "Ranch"
test("an existing picture wins over a carried one", …);    // pick for "ranch", renamed to linked "BBQ" → "bbq"; no changes
test("no picture takes the link away", …);                 // pick null on "Ranch" → { optionName: "Ranch", ingredientId: null }
test("the same choice in two questions is saved once", …); // two "Ranch" rows, one pick → 1 change
test("nothing changed saves nothing", …);                  // []
test("a new ingredient needs no approval", …);             // { ingredient: null, needsApproval: false, usedIn: 0 }
test("an ingredient in use needs approval", …);            // linked in 2 products → needsApproval true, usedIn 2
test("a failed first upload is picked up again", …);       // same name, unused, no photo → that ingredient, needsApproval false
```

- [ ] **Step 2:** Run `npm test -- optionPictures`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement the functions above.
- [ ] **Step 4:** Run the tests again. Expected: 10 pass.

### Task 5: Picture picker in the options editor

**Files:**
- Create: `frontend/src/features/cms/components/PicturePicker.tsx`
- Modify: `components/ProductOptionsEditor.tsx`, `components/CmsProducts.tsx`, `components/OptionLinksEditor.tsx`

**Interfaces:**
- Consumes: Task 4, `PhotoField` (Task 2), and the existing `foodStudioService` functions.
- Produces: `ProductOptionsEditor` gains the prop `studio: FoodStudio`. The picker:

```ts
export function PicturePicker(props: {
  optionName: string; heading: string; current: string | null;
  studio: FoodStudio; products: CatalogProduct[];
  onPick: (ingredientId: string | null) => void;
  onIngredient: (ingredient: Ingredient) => void; // added or changed here, so the page can show it at once
  onClose: () => void;
}): ReactNode;
```

- [ ] **Step 1:** Add `savedName` and `pick` to `ChoiceRow`. Copied groups have no saved name; their pictures appear by name.
- [ ] **Step 2:** Put a 44-pixel picture button before each choice's name, labelled "Picture for Ranch", or "Add a picture for Ranch" when empty. It is disabled until the choice has a name.
- [ ] **Step 3:** Build the picker as a `<dialog>` opened with `showModal()`: a search box, the library as a grid of buttons, **Upload a new picture**, and **No picture**. If other products offer the same name, say: "14 other products offer Ranch. They will show this picture too."
- [ ] **Step 4:** Upload follows `uploadTarget`:
  - **New:** choose a file, see it, and confirm with "Use this picture". Then add the ingredient, upload, approve, and pick it. *Kind* is preselected with `kindOf` and can be changed; when it gives no answer, use *Other*.
  - **In use:** upload a draft and show it beside the current picture with the button "Replace in all 14 products". Closing keeps the draft for the Food Studio.
  - Show the existing warning when the photo has a background, and the R2 message when storage is off.
- [ ] **Step 5:** Save the options first, then `linkOptions(linkChanges(…))` when it is not empty. If only the second call fails, keep the picks and say "Options saved, but the pictures were not. Save again to retry." Saved rows come back in the order they were sent, so copy each pick over by position. For a renamed option, first turn its carried picture into a pick for the new name.
- [ ] **Step 6:** In the Food Studio, add a line above `OptionLinksEditor`: "You can also choose these while editing a product."
- [ ] **Step 7: Check in the browser:**
  - Upload Ranch in one product. A second product offering Ranch shows it, in the CMS and to customers.
  - Rename an option and save. Its picture stays, and other products are unchanged.
  - Block the option-links request. The message shows, the picks stay, and saving again works.
  - Use the picker with only the keyboard: open, search, choose, and Escape returns to the button.

### Task 6: No misleading option pictures

**Files:**
- Modify: `frontend/src/features/menu/types/customization.types.ts`, `services/menuApiMappers.ts`, `components/ProductCustomizationPresenter.tsx` (in `frontend/src/features/menu/`), both CMS READMEs
- Test: `frontend/src/features/menu/services/menuApiMappers.test.ts`

**Interfaces:**
- Produces: `ModifierOption.plain?: true`, meaning "show only the name". `art` stays, because `composeDish` still uses it to tell what an option is.

- [ ] **Step 1: Write the failing tests** using `mapApiModifierGroups(groups, "chicken-sandwich")`:

```ts
test("a choice nothing matches is plain", …);       // "Extra crispy", no ingredient → plain true
test("leaving something out is plain", …);          // "No ranch" and "Without cheese" → plain true
test("a drawing with the same name is shown", …);   // "Ranch" → plain undefined, art "sauce-ranch"
test("a linked photo is always shown", …);          // "No ranch" with files → plain undefined, photo set
```

- [ ] **Step 2:** Run `npm test -- menuApiMappers`. Expected: FAIL on the two `plain` tests.
- [ ] **Step 3:** Set `plain` when the option has no approved photo and no ingredient drawing, and either `dishFor(name)` finds nothing or the name matches `/^(no|without)\b/i`.
- [ ] **Step 4:** Run the tests again. Expected: 4 pass.
- [ ] **Step 5:** Leave the picture out for plain options. When every option of a question is plain, use the short row layout instead of tall cards.
- [ ] **Step 6: Check in the browser** at 390 and 1440 pixels: a question with pictures, one with some, and one with none.
- [ ] **Step 7:** Document the picker and the rename rule in both CMS READMEs, and correct "a renamed choice must be linked again" in `food-studio.md`. Run the frontend checks.
- [ ] **Checkpoint:** stop for the user to review and commit step 2.

---

## Step 3: where the exploded view appears

### Task 7: Finished dishes on cards, opened on request

**Files:**
- Modify: `frontend/src/components/shared/FoodIllustration.tsx`; `types/home.types.ts`, `data/mockHome.ts`, `data/staticHome.ts`, `components/HomeCarousel.tsx`, `presenters/HomePresenter.tsx` in `frontend/src/features/home/`; `MenuCategoryGrid.tsx`, `MenuItemCard.tsx`, `ProductCustomizationPresenter.tsx` in `frontend/src/features/menu/components/`
- Test: `frontend/src/features/home/homeSlides.test.ts`

**Interfaces:**
- Produces: `HomeSlide.exploded?: boolean`. The `explodeOnHover` prop is removed completely.

- [ ] **Step 1: Write the failing test:** in both `homeSlides` and `staticHomeSlides`, exactly one slide has `exploded: true`, and its `art` is a sandwich.
- [ ] **Step 2:** Run it. Expected: FAIL. Set `exploded` on `crispy-chicken-sandwich` and `choose-restaurant`, and pass it on in `HomeCarousel`. Run it again. Expected: PASS.
- [ ] **Step 3:** Remove `explodeOnHover` from `FoodIllustration` and its three uses. Cards keep their hover shadow.
- [ ] **Step 4:** In `ProductCustomizationPresenter`, remove `OPEN_DELAY_MS`, the effect that opens the dish, and `setExploded(true)` in `choose`. Add `aria-expanded` to the button.
- [ ] **Step 5: Check in the browser:** nothing on `/` or `/menu` comes apart on hover; one slide is apart; the product window opens finished; choices do not open it; once open it stays open while choices change.

### Task 8: Never mix photos and drawings

**Files:**
- Modify: `frontend/src/features/food-art/composeDish.ts`, `ProductCustomizationPresenter.tsx`
- Test: `frontend/src/features/food-art/composeDish.test.ts`

**Interfaces:**
- Produces: `LivePart.fixed: boolean` (always in the dish, not chosen and not served beside it), and

```ts
export type LiveDish = { parts: LivePart[]; comesApart: boolean; look: "photos" | "drawings" };
export function canOpen(dish: LiveDish, productHasPhoto: boolean): boolean;
```

Rules: `look` is `photos` when there is at least one fixed part and every fixed
part has a photo. Then parts without a photo are left out. Otherwise all photos
are removed, and a choice without a drawing of its own is left out. `canOpen` is
`comesApart && (!productHasPhoto || look === "photos")`.

- [ ] **Step 1: Write the failing tests** for a chicken sandwich:

```ts
test("one photo is not enough", …);                    // photo for lettuce only → "drawings", no part has a photo
test("all fixed layers have photos", …);               // → "photos", every part has a photo
test("a choice without a photo is left out", …);       // photos + chosen sauce without photo → no sauce part, look stays "photos"
test("a photographed product opens only with photos", …); // canOpen(drawings, true) false; (photos, true) true; (drawings, false) true
```

- [ ] **Step 2:** Run `npm test -- composeDish`. Expected: FAIL.
- [ ] **Step 3:** Implement the rules at the end of `composeDish`, and use `canOpen` for the button.
- [ ] **Step 4:** Run the tests again. Expected: 4 pass.
- [ ] **Step 5: Check in the browser:** a product with a photo and drawn layers has no "See what's inside" button.
- [ ] **Step 6:** Update "What customers see" in `food-studio.md`, and the home and menu frontend READMEs. Run the frontend checks.
- [ ] **Checkpoint:** stop for the user to review and commit step 3.

---

## Step 4: the exploded view editor

### Task 9: Store the style, sizes, and the customer's choice

**Files:**
- Create: `backend/migrations/0008_recipe_style.sql`
- Modify: `models.py`, `schemas.py`, `service.py`, `repository.py`, `router.py` in `backend/app/features/ingredients/`; `models.py`, `ports.py`, `schemas.py`, `service.py`, `repository.py` in `backend/app/features/menu/`; `docs/architecture/database-schema-draft.md`, `docs/features/cms/backend/food-studio.md`
- Test: `backend/tests/test_ingredients_api.py`

**Interfaces:**
- Produces, for the CMS (`PUT /recipes/{productId}` and the library):

```text
{ style: "stack" | "bowl" | "none" | null, replaces,
  parts: [{ ingredientId: string | null, optionGroup: string | null,
            label, place: "stack" | "side", size: "small" | "normal" | "large" }] }
```

- Produces, for customers: `recipeStyle` on the product, and on each recipe part `ingredient` (now may be null), `optionGroup`, and `size`.

`optionGroup` is the question's **title**, matched like option names (capital
letters and extra spaces do not matter). Every size of a product and every menu
import then keep working.

- [ ] **Step 1: Write the migration:**

```sql
-- How a product comes apart. NULL: not set up, so the built-in drawing stays.
-- Parts in `parts_json` may now also have `size`, and `optionGroup` in place of
-- `ingredientId`.
ALTER TABLE product_recipes ADD COLUMN style TEXT
    CHECK (style IS NULL OR style IN ('stack', 'bowl', 'none'));
```

- [ ] **Step 2: Write the failing tests:**

```python
def test_a_recipe_keeps_its_style_sizes_and_choice(admin): ...
    # stack: bun (large), "Choose a Sauce" slot, lettuce → same order, style, and size in the CMS and
    # customer answers; the slot has ingredient None and optionGroup "Choose a Sauce"
def test_changing_only_the_style_is_saved(admin): ...        # new updatedAt, style "bowl"
def test_recipes_from_before_have_no_style(admin, d1): ...   # insert an old row by SQL → style None, size "normal"
@pytest.mark.parametrize(...)
def test_bad_recipe_parts_are_refused(admin, part): ...
    # both ingredientId and optionGroup, neither, size "huge" → 422
def test_a_dish_that_opens_needs_two_layers(admin): ...      # style "stack", one part in the dish → 422
```

- [ ] **Step 3:** Run `python -m pytest tests/test_ingredients_api.py -q`. Expected: the new tests FAIL, and the existing ones pass.
- [ ] **Step 4:** Implement:
  - `size` defaults to `normal` when a stored part has none.
  - The menu's `get_recipe` uses `LEFT JOIN food_ingredients`, or slots would disappear.
  - Check only ingredient IDs that are not null, and name slots `Choice: <title>` in the activity log.
  - The "nothing changed" shortcut in `save_recipe` also compares the style.
  - `POST /setup` keeps saving recipes without a style.
- [ ] **Step 5:** Run `python -m pytest -q`, and rehearse with `npx wrangler d1 migrations apply crunchicks_binding --local`. Expected: all pass, `0008` applied.
- [ ] **Step 6:** Update the ER diagram and the API contract in `food-studio.md`.

### Task 10: Automatic layout

**Files:**
- Create: `frontend/src/features/food-art/arrange.ts`, `frontend/src/features/food-art/drawingSizes.ts`
- Test: `arrange.test.ts` and `drawingSizes.test.ts` beside them

**Interfaces:**
- Produces:

```ts
export type LayerSize = "small" | "normal" | "large";
export type LayerShape = { aspect: number; size: LayerSize }; // aspect = height / width
export type Placed = { at: readonly [number, number]; open: readonly [number, number]; width: number };
export type Arranged = { zoom: number; placed: Placed[] };
export function arrangeStack(layers: readonly LayerShape[]): Arranged; // from the bottom to the top
export function arrangeBowl(layers: readonly LayerShape[]): Arranged;  // first the bowl, then its base

// drawingSizes.ts
export const drawingAspect: Readonly<Record<string, number>>; // every file in public/food
```

- [ ] **Step 1: Write the failing tests:**

```ts
test("is close to the sandwich placed by hand", …); // the 6 layers of `dishes["chicken-sandwich"]`, pickles small:
                                                    // every `at` and `open` height within 7 of today's
test("layers stay in order", …);                    // 2, 6, and 10 layers: heights strictly decrease from bottom to top
test("nothing leaves the frame", …);                // 2, 6, 10, and 30 layers, tall and flat, both functions:
                                                    // open edges within 0 to 100 up and down
test("many layers shrink", …);                      // width with 10 layers < width with 6
test("bowl contents sit above the bowl", …);        // every open height after the first is < 80
```

`drawingSizes.test.ts` reads the size from each WebP header in `public/food` and
expects the table to match within 0.01, so a new drawing cannot be forgotten.

- [ ] **Step 2:** Run `npm test -- arrange drawingSizes`. Expected: FAIL.
- [ ] **Step 3:** Implement the stack rule that was tried:

```ts
const WIDTH = { small: 38, normal: 48, large: 60 };
// n layers, each `width * aspect` high; `mean` is their average height
const step = n > 1 ? Math.min(20, (96 - mean) / (n - 1)) : 0; // between centres, apart
const shrink = Math.min(1, step / (0.55 * mean) || 1);         // layers may overlap by almost half
const rise = 0.23 * mean * shrink;                             // between centres, finished
// height of layer i: at = 50 - (i - (n - 1) / 2) * rise, open = the same with `step`
const zoom = Math.min(1.5, 88 / (rise * (n - 1) + mean * shrink), 92 / widest);
```

Very tall photos: first shrink all widths until `mean` is at most 40, and at the
end shrink them again if an edge still leaves the frame. The bowl rule does the same.

- [ ] **Step 4:** Implement the bowl rule, based on today's rice platter. The bowl is 62 wide, finished at (50, 65) and apart at (50, 80). The base is 52 wide, at (50, 57) and (50, 64). The rest are 34 wide (small × 0.75, large × 1.2) in rows of two, left and right by turns: 11 from the centre finished and 19 apart. Finished rows start at height 49 and rise by 5. Apart, rows are spread evenly from 40 up to 14, and with more than two rows the widths shrink by `2 / rows`. Zoom is 1.35.
- [ ] **Step 5:** Run the tests again. Expected: all pass.

### Task 11: Show the arranged dish to customers

**Files:**
- Modify: `composeDish.ts` and `ingredientArt.ts` in `frontend/src/features/food-art/`; `types/menuApi.types.ts`, `types/customization.types.ts`, `services/menuApiMappers.ts`, `ProductCustomizationPresenter.tsx` in `frontend/src/features/menu/`
- Test: `composeDish.test.ts`, `menuApiMappers.test.ts`

**Interfaces:**
- Consumes: Tasks 8, 9, and 10.
- Produces:

```ts
// ingredientArt.ts
export type DishStyle = "stack" | "bowl" | "none";
export type DishLayer = { label: string; place: "stack" | "side"; size: LayerSize } & (
  | { optionGroup: string }
  | { optionGroup?: undefined; drawing: string | null; photo?: Photo }
);
export type Arrangement = { style: DishStyle; layers: readonly DishLayer[] };
// new optional field on LiveDishInput and ProductCustomization
arrangement?: Arrangement;
```

Without an `arrangement`, nothing changes. With one:

- `none`: the built-in finished dish, and `comesApart` is false.
- `stack` or `bowl`: the layers take the place of the built-in drawing, and `side` layers join the items beside the dish.
- A slot shows what was chosen in that question, one layer per choice, up to 3. Before a choice, a drawn dish shows a faded layer and a photographed dish leaves it out. A slot whose question does not exist is skipped.
- A sauce slot becomes the sauce spread only in a drawn stack. Otherwise the sauce is in a cup beside the dish.
- If a fixed layer has neither photo nor drawing, the dish falls back to the built-in finished picture and does not open.

- [ ] **Step 1: Write the failing tests:**

```ts
test("no arrangement changes nothing", …);              // the sandwich gives the same parts as before
test("a stack follows the admin's order", …);           // labels from bottom to top
test("the customer's choice fills its slot", …);        // choosing "Crispy tenders" puts it in place of the slot
test("a question that was renamed is skipped", …);      // no part, no error, the others stay
test("a layer without any picture keeps it closed", …); // comesApart false
test("a sauce in a photographed stack is beside it", …);// labelAt "below"
test("none never opens", …);                            // comesApart false
```

  In `menuApiMappers.test.ts`: `recipeStyle: null` gives no `arrangement`, and a part with `ingredient: null` does not throw.

- [ ] **Step 2:** Run both test files. Expected: FAIL.
- [ ] **Step 3:** Implement. Keep the arranged part in its own function, `arrangedParts`, so `composeDish` does not grow.
- [ ] **Step 4:** Run the tests again. Expected: all pass.

### Task 12: The "What's inside" editor

**Files:**
- Create: `frontend/src/features/cms/components/LayerList.tsx`, `components/DishPreview.tsx`, `frontend/src/features/cms/dishPreview.ts`
- Modify: `components/RecipeEditor.tsx`, `components/IngredientForm.tsx`, `components/CmsProducts.tsx`, `foodStudio.ts`, `types/foodStudio.types.ts`, `services/foodStudioService.ts`, `frontend/src/features/food-art/ingredientArt.ts`, `frontend/src/features/food-art/dishFor.ts`, `frontend/package.json`, both CMS READMEs
- Test: `frontend/src/features/cms/dishPreview.test.ts`

**Interfaces:**
- Consumes: `composeDish`, `canOpen`, `LiveDish`, `linksOf`.
- Produces:

```ts
// dishPreview.ts
export function previewInput(product: CatalogProduct, style: DishStyle, parts: RecipePart[], studio: FoodStudio): LiveDishInput;
export type LayerProblem = { index: number; text: string };
export function layerProblems(parts: RecipePart[], studio: FoodStudio, product: CatalogProduct, productHasPhoto: boolean): LayerProblem[];
// foodStudioService.ts
export function saveRecipe(productId: string, style: DishStyle | null, parts: RecipePart[], replaces: string | null): Promise<Recipe>;
```

- [ ] **Step 1: Write the failing tests** for `layerProblems`:

```ts
test("a drawn dish needs a photo or drawing for each layer", …); // neither → "Lettuce needs a photo"
test("a photographed product needs photos everywhere", …);       // drawing only → "Lettuce needs a photo"
test("a question that is gone is reported", …);                  // "The question \"Choose a Sauce\" no longer exists"
test("a complete dish has no problems", …);                      // []
```

- [ ] **Step 2:** Run `npm test -- dishPreview`. Expected: FAIL. Implement `dishPreview.ts`. Expected: 4 pass.
- [ ] **Step 3:** Run `npx npm@10 install --save-exact @dnd-kit/react@0.5.4 @dnd-kit/helpers@0.5.4`. Build `LayerList` with `DragDropProvider`, `useSortable`, and `move`, using a drag handle on each row. Keep the Up, Down, and Take out buttons.
- [ ] **Step 4:** Rebuild `RecipeEditor` as in the spec's sketch: the style choice, the layers from top to bottom with a size each, **Add layer** (the library, plus "Customer's choice: Choose a Sauce" for each question), the preview, and the list of problems. While nothing is set up, an extra style, "Built-in drawing", is selected; saving another style removes it. Problems do not block saving. They say "Customers cannot open this dish yet."
- [ ] **Step 5:** Build `DishPreview` with `LiveDish`, a **Take apart** button, and a Phone / Desktop switch that changes the frame's shape. It preselects the first choice of each question.
- [ ] **Step 6:** Let staff choose the drawing of a bowl. Add `vesselDrawings = { bowl: … }` beside `partDrawings`, and use it only in `IngredientForm` and `getDish`. Adding it to `partDrawings` would change which picture stands for rice and mash.
- [ ] **Step 7: Check in the browser:**
  - Build a sandwich from nothing by mouse, by keyboard only, and with touch at 390 pixels.
  - Compare the preview with the customer's product window, on phone and desktop, for a sandwich, a wrap, and a bowl. Adjust the numbers in `arrange.ts` here if something looks wrong; the tests must still pass.
  - Rename the sauce question. The editor warns, and customers still see the dish.
  - A product nobody has set up looks the same as before this step.
  - Turn on reduced motion. The dish opens without moving.
- [ ] **Step 8:** Update the CMS READMEs, `docs/implementation-plan.md`, and the current-status list in `CLAUDE.md`. Run the frontend checks and `python -m pytest -q`.
- [ ] **Checkpoint:** stop for the user to review and commit step 4.

---

## Step 5: background removal trial

### Task 13: Test it before building it

This needs R2 on, access to the Cloudflare account, and about ten real
ingredient photos. It costs a small number of image transformations.

Cloudflare documents `segment=foreground`. We could not confirm that it works
through a Worker's Images binding, which output formats keep transparency, or
whether it is still in beta.

- [ ] **Step 1:** Ask the user before using the account.
- [ ] **Step 2:** In a throwaway Worker outside this repository, cut out ten photos, including white sauce, lettuce, and pickles, with the binding and with the URL form.
- [ ] **Step 3:** Record in `food-studio.md`: which form works, whether transparency survives in WebP, the time and cost per photo, and how many of the ten staff would accept.
- [ ] **Step 4:** Eight or more acceptable: write a separate plan for a **Remove background** button that saves a draft. Fewer: keep uploading finished cut-outs.

---

## Before release

- `scripts/deploy-cloudflare.sh` already applies migrations first, so `0008` is in place before the new code runs.
- R2 must be on, or every upload shows the "not switched on" message.
- To go back, deploy the earlier version. The new column can stay. Recipes that already contain a "Customer's choice" layer must have it taken out first, because the earlier Food Studio API cannot read it and its page would fail. Customers are not affected: the earlier menu API skips such layers.
