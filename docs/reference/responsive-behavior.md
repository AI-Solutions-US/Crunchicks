# Responsive Behavior

## Desktop

- Representative viewport: 1920 x 900.
- Header exposes text links for Menu, Restaurants, Offers, and Catering.
- Homepage uses wide carousel and promotional/card layouts.
- Crowd-favorite cards use multiple columns.
- Menu section routes use a sticky left category navigator (`250x44px` rows)
  beside the full-menu content; product cards are two columns at `1920`.
- Product detail opens as a centered modal (about `50vw`, capped near `880px`)
  over the dimmed/blurred menu.
- Rewards uses a tall full-bleed hero (about `794px` visible at `1920x900`).
- Rewards freebies are a single-column vertical stack at `1440`; the points
  section uses sticky cards `400px` wide with top offsets `150px`, `165px`,
  `180px`, and `195px` over a fixed orange background.
- Footer presents an extensive link area.

## Tablet

- Representative viewport: 1024 x 768.
- Reference retains the desktop navigation information architecture while
  tightening content density and adapting grids.
- The local app now uses deliberate tablet variants through `md:` breakpoints:
  four-column menu categories, two-column offers, split rewards hero/cart
  compositions, and the desktop sticky section sidebar from `md`.
- Remaining tablet density validation is tracked as `RESP-01`.

## Mobile

- Representative viewport: 390 x 844.
- Header is compact and includes the far-left menu control, centered brand,
  Sign Up, and bag/rewards controls.
- Fixed bottom tabs expose Home, Offers, Menu, Rewards, and Bag.
- Menu categories and product sections use image-backed compact
  stacked/horizontal presentation.
- Menu section routes replace the sidebar with a horizontally scrollable
  category tab row (about `42px` tall, `3px` active underline) sticky at
  `top-16`; the active tab is auto-centered.
- Product detail is a full-width bottom sheet (`390x827` at `390x844`) with
  rounded top corners.
- Rewards hero should be `480px`–`560px` tall and stack copy, CTA, and artwork.
- Rewards freebies become a three-slide carousel; the vertical desktop grid is
  hidden. Points cards use mobile top offsets `131px`, `139px`, `148px`, `157px`,
  and `9px`, about `90%` width and `12px` radius.
- Footer remains a vertically accessible link collection.

## Observed overflow

- Base styles set `overflow-x: hidden`.
- Browser capture scale may report a document width different from the requested viewport.
- No intentional horizontal page overflow was observed.

## Ordering flows

- Product customization at `1440x900` is a centered `880x855` scrollable dialog
  with sticky footer; at `390x844` it becomes a `390x827` full-width sheet with
  horizontally scrollable side/drink/add-on rails.
- Bag at `1440x900` uses a single `1088px` content column with inline map and
  horizontal recommendation rail; at `390x844` the same sections stack in a
  `358px` column and the payment buttons stack vertically.
- Store locator at `1440x900` places a `480x769` map canvas beside a `376px`
  result list inside an `880x855` dialog; at `390x844` the map fills a
  `388x745` canvas in a `388x825` dialog and adds a `List View` toggle.
- Detailed specs:
  [`../features/order-customization/frontend/README.md`](../features/order-customization/frontend/README.md),
  [`../features/bag/frontend/README.md`](../features/bag/frontend/README.md),
  [`../features/store-locator/frontend/README.md`](../features/store-locator/frontend/README.md).

## Local implementation gaps

- Local captures show generic placeholder media and different vertical rhythm
  at all widths.
- Mobile and tablet need explicit component variants for hero, cards, location
  prompts, footer, and safe-area/bottom-navigation spacing.

## Unknown

- Exact CSS breakpoint thresholds.
- Intermediate-width behavior.
