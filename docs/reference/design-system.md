# Design System

## Confidence

Unless marked as inferred, values below are directly observed in browser/computed styles.

## Colors

- **Primary orange:** observed in primary calls to action and brand content.
  The reference product-modal primary CTA computed as `rgb(242, 86, 0)`
  (`#f25600`); exact brand hex values should remain replaceable through local
  semantic `brand` tokens.
- **Primary dark text:** computed as `rgb(31, 31, 31)` on inspected headings.
- **Body text:** computed as `rgb(0, 0, 0)`.
- **Background:** predominantly white/light surfaces; transparent or white in
  inspected base styles.
- **Menu navigator hover/active surface:** `rgb(245, 241, 239)` (`#f5f1ef`).
- **Offer badge teal:** `rgb(1, 132, 126)` (`#01847E`).
- **Offer CTA dark:** `rgb(31, 31, 31)` (`#1f1f1f`).
- **Modal scrim:** `rgba(98, 96, 96, 0.6)` plus approximately `blur(2px)` on
  the background.
- **Local semantic tokens:** `brand #c2410c`, `brand-dark #9a3412`,
  `wood #3a2318`, `sun #ffc629`, `cream #fff4e3`, `surface #f5f3f0`,
  `text-primary #212121`, `text-secondary #625d58`, `border #e6e1da`.

## Typography

- **Primary font:** `Chicken Sans`
- **Fallback:** `system-ui, sans-serif`
- **Body size:** `16px`
- **Body weight:** `400`
- **Heading style observed:** `20px`, weight `700`, `rgb(31, 31, 31)`
- **Font weights available:** `400` and `700` font faces
- **Font display:** `auto`
- **Font rendering:** optimized legibility and antialiasing
- **Menu navigator label:** computed about `13.33px`, weight `400` (visually
  bold because of the brand typeface); design target is `14px` with a bold
  label for the selected item.
- **Offer card title:** `14px` / `18px`, weight `700`.
- **Offer CTA:** `12px`.
- **Modal title:** large centered heading, approximately `28px`–`30px` bold.
- **Rewards hero headline:** large display size, roughly `44px`–`56px` at
  desktop in the reference capture.

## Layout

- The base page is a full-width React layout with no fixed body margin.
- Horizontal overflow is deliberately hidden in the base styles.
- `scroll-padding-top` is `120px`.
- `scroll-padding-bottom` is `100px`.
- Menu section pages render all categories on one page; the reference section
  heading lands at `y = 182` after an anchor scroll at `1280x720`.
- Menu product grid: two columns, `398x156px` cards, `16px` gaps at
  `1920x900`.
- Menu product modal: desktop width about `50vw` capped near `880px`
  (`640px` at `1280`, `720px` at `1440`, `882px` at `1920`), max height about
  `90vh`, centered with `16px`–`24px` breathing room; mobile full-width bottom
  sheet with `16px 16px 0 0` top corners.
- Offer grid: four columns at `1440x900`, `267x232px` cards, `12px` gaps.
- Rewards hero: about `794px` visible below the sub-navigation at `1920x900`;
  target `700px`–`800px` desktop and `480px`–`560px` mobile.
- Homepage has a full-width campaign carousel, pickup/delivery CTAs, photographic crowd-favorites cards, stacked promotional story cards, and a large footer.
- Menu has a location banner, promotional area, image-backed category controls, grouped product sections, and location-dependent ordering entry.
- Footer is organized into multiple support, company, legal, ordering, social, disclaimer, and copyright groups.

## Component measurements

- Inspected heading: `20px` and weight `700`
- Inspected body: `16px` and weight `400`
- Menu navigator row: `250x44px`, radius `8px`, gap `8px`, icon `53x40px`
  with `4px` radius.
- Offer card: `267x232px`, radius `12px`, inferred `16px` padding, shadow
  `0 1px 4px rgba(31,31,31,0.1)`; badge `107x21px`, padding `2px 8px`,
  radius `0 0 5px`; CTA `44x24px`, radius `4px`.
- Product modal close button: `36x36px`, radius `12px`.
- Product modal footer CTAs: `40px`–`42px` tall, pill radius; reference gap
  `12px`, designer target `24px`.
- Reference cards and controls use a mix of `4px`, `5px`, `8px`, `12px`, and
  `16px` radii plus full pills.

## Radius scale

The designer prefers `4px` or `8px` depending on size; larger values are
allowed only for large surfaces.

| Use | Radius |
|---|---|
| Tags, chips, small buttons, inputs | `4px` |
| Cards, sidebar items, image containers, standard modals | `8px` |
| Reference offer card / close button (optional) | `12px` |
| Reference large modal (optional) | `16px` |
| Pill CTAs | `9999px` |

## Spacing

- Stacked buttons: `24px` gap (designer instruction; reference modal uses
  `12px`).
- Inline button groups: `12px`–`16px`.
- Card grid gaps: `12px`–`16px` (reference offers `12px`; menu product cards
  `16px`).
- Sidebar item gap: `8px`.
- Major section rhythm: `32px`–`48px`.

## Icon system

Use Google Material Symbols for new and replaced icons. The preferred
implementation is inline Material Symbols SVG paths inside the existing
`Icon` component; the official Material Symbols Outlined font is an acceptable
alternative. Do not add a new icon dependency. See
[`../features/foundation/frontend/ui-refinements.md`](../features/foundation/frontend/ui-refinements.md)
for the name mapping and usage rules.

## Designer directives

- Menu navigation: light hover surface, visibly deeper selected surface; do not
  use the same treatment for both.
- Use Google Material icons.
- Default to `4px`/`8px` radii; pills remain fully rounded.
- Stacked buttons use `24px` spacing.
- Offer cards: artwork first, tags stacked over the top of the artwork.
- Rewards hero: significantly taller, matching the reference’s full-bleed
  campaign banner.

## Breakpoints

- Desktop representative viewport: 1920 x 900
- Tablet representative viewport: 1024 x 768
- Mobile representative viewport: 390 x 844
- Mobile bottom navigation is present and exposes Home, Offers, Menu, Rewards, and Bag.
- Desktop navigation exposes text links for Menu, Restaurants, Offers, and Catering plus brand, Rewards, Sign Up, and bag controls.
- Tablet preserves the desktop information architecture while adapting content density; exact breakpoint thresholds remain unknown.

## Inferred

- The carousel and category cards use repeated card/grid components.
- The main layout is designed from a shared mobile-first responsive shell, based on observed viewport behavior.

## Audit gap

The local implementation currently does not reproduce the reference asset-led
visual system: its main imagery is represented by geometric placeholders and
its typography is a system fallback. This is the highest-impact design-system
gap and is tracked as `SHELL-01` in
[`inconsistencies.md`](./inconsistencies.md).

The menu single-page navigator, product modal, offer badge stacking, rewards
hero height, Material icon system, radius scale, and button spacing are
implemented in the local frontend. Their feature docs remain the current design
targets for future changes.

## Ordering-flow measurements

- Product customization dialog at `1440x900`: `880x855` at `x=280 y=23`,
  `16px` radius, `880x288` hero, `36x36` close button, `728x42` title, and a
  sticky footer with a `376x48` orange CTA.
- Mobile customization dialog at `390x844`: `390x827` full-width sheet with
  rounded top corners and horizontally scrollable option cards.
- Bag content column: `1088px` at `x=176`, page height `1766px`; mini map is
  `1088x200`; email input `1056x42`; mobile content column `358px`.
- Locator dialog at `1440x900`: `880x855` with a `480x769` map canvas and
  `376x132` result cards; `Pick Up Here` is a `120x37` orange pill.
- Locator mobile dialog: `388x825` with a `388x745` map canvas.
- Primary action orange for these flows computed as `rgb(242, 86, 0)`;
  body font remains `Chicken Sans`, system-ui fallback.
- Exact component specs are linked from
  [`../features/order-customization/frontend/README.md`](../features/order-customization/frontend/README.md),
  [`../features/bag/frontend/README.md`](../features/bag/frontend/README.md), and
  [`../features/store-locator/frontend/README.md`](../features/store-locator/frontend/README.md).

## Unknown

- Exact full brand palette beyond the measured CTA orange and surfaces
- Desktop and tablet breakpoint thresholds
- Exact input and form-control dimensions
- The rewards hero’s exact final pixel height (the live page stayed in a
  loading skeleton during inspection; the capture shows at least ~794px
  visible at `1920x900`)
- Material Symbols weight/fill settings used by the reference
- The final decision between brand-orange and dark-neutral selected states for
  the local menu navigator