# Menu Product Detail Modal

## Status

Implemented in the local frontend using Next.js 16 intercepting and parallel
routes. See **Implementation** below. The modal shell is the correct base for
the richer reference customization surface documented in
[`../order-customization/frontend/README.md`](../order-customization/frontend/README.md);
option groups and bag edit mode are not yet implemented.

## Implementation

- `app/menu/layout.tsx` renders `{children}` and a `modal` slot.
- `app/menu/@modal/default.tsx` returns `null`.
- `app/menu/@modal/(.)picker/[productId]/page.tsx` intercepts soft navigation
  from a menu card and renders `MenuPickerModal` with `mode="intercepted"`.
- `app/menu/picker/[productId]/page.tsx` is the direct-visit fallback. It renders
  the same modal with `mode="standalone"` over a `bg-surface` background.
- Both slot and fallback pages wrap their async content in `Suspense`. This is
  required by `cacheComponents: true`: `params`/`searchParams` access outside
  `Suspense` caused a blocking-prerender build error.
- `MenuPickerModal` owns dialog semantics, body scroll lock, focus trap, Escape
  handling, and close behavior. Intercepted close calls `router.back()`;
  standalone close calls `router.push(callbackUrl ?? "/menu")`.
- `MenuPickerCard` renders media, title, description, additional information,
  price, `AddToBagButton`, and the availability link. Footer CTAs are stacked
  with a `24px` gap.

Verified browser metrics:

- `1280x720`: `640x684`, radius `16px` (reference `640x686`).
- `1440x900`: `720x778` (content-driven; reference `720x851`).
- `1920x900`: `880x778` (reference `882x817`).
- `390x844`: `390x827`, bottom sheet, radius `16px 16px 0 0`.
- Close button: `36x36`, `aria-label="Close Window"`.
- Body overflow is `hidden` while open and restored on close.
- The menu remains mounted behind the modal; backdrop clicks do not close it.

## Summary

In the reference, selecting a menu item opens a **route-backed modal** over the
menu page. The menu remains visible behind a blurred/dimmed backdrop, and
closing the modal returns the user to the exact section and scroll position
they came from.

The earlier local implementation navigated to a standalone
`/menu/picker/[productId]` page with a large card on an abstract background.
That content is now reused inside the modal surface.

## Observed reference behavior

Evidence captured at `https://www.popeyes.com/menu/section/sandwiches`.

### Opening

- Product card is an anchor:
  `/menu/picker/<id>?callbackUrl=<encoded current menu URL>`
- Example:
  `/menu/picker/a99dfd5a-...?callbackUrl=%2Fmenu%2Fsection%2Fsandwiches%3Fid%3Dsandwiches%26sectionId%3Db6d2ad62-...`
- Clicking the card:
  - Changes the URL to the picker route.
  - Adds one history entry.
  - Keeps the menu page mounted behind the modal.
  - Locks body scroll (`overflow: hidden`).
  - Renders a `role="dialog"` modal.

### Backdrop

- Fixed full-screen scrim: `rgba(98, 96, 96, 0.6)`.
- The page behind the modal is blurred (`blur(2px)` observed on the background
  surface).
- The combined effect is a grey, out-of-focus menu behind the modal.
- Clicking the backdrop does **not** close the modal in the reference.

Screenshot: `screenshots/reference/menu-product-modal-desktop-1280x720.png`

### Modal geometry

| Viewport | Modal card | Position | Radius |
|---|---|---|---|
| `1280x720` | `640x686` | centered, `y=17` | `16px` |
| `1440x900` | `720x851` | centered, `y=25` | `16px` |
| `1920x900` | `882x817` | centered, `y=41` | `16px` |
| `390x844` (mobile) | `390x827` | full width, `y=17` | `16px 16px 0 0` |

Guidance:

- Desktop width: approximately `50vw`, capped around `880px`.
- Desktop max height: approximately `90vh`–`95vh`, with `16px`–`24px` vertical
  breathing room.
- Mobile: full-width bottom sheet with top corners rounded; keep the bottom
  flush with the viewport.
- Surface: white/cream modal card; content scrolls inside the modal.

Screenshots:

- `screenshots/reference/menu-product-modal-mobile-390x844.png`
- `screenshots/reference/menu-product-modal-direct-1440x900.png`

### Modal content structure

Top to bottom:

1. **Media area** with the product illustration/image.
2. **Close button** at the top-right.
   - `36x36px`
   - Background `rgba(245, 241, 239, 0.8)`
   - Radius `12px`
   - Material `close` icon in brand orange
   - `aria-label="Close Window"`
3. **Centered product title** (large, bold).
4. **Scrollable body**:
   - Description heading + body copy.
   - Divider.
   - Additional information heading + body copy.
   - Nutrition note / link.
5. **Sticky footer** with a top border and two full-width stacked buttons:
   - Primary: `Start Order` (brand orange, pill, `40px` tall in reference).
   - Secondary: `Check Price & Availability` (outline, pill, `42px` tall).
   - Reference gap between buttons: `12px`.
   - Designer instruction: use `24px` between stacked buttons.

The local picker content (description, additional information, price, add to
bag, availability link) can be reused inside the modal. Do not invent
customization options or pricing behavior.

Availability caveat: later inspections of the full customization surfaces with
meal/side/drink groups did **not** show `Check Price & Availability`; those
surfaces used `Add to Bag - ${price}` with quantity controls. The secondary CTA
above is evidence from an earlier compact product-modal state only. See
[`../../order-customization/frontend/option-groups.md`](../../order-customization/frontend/option-groups.md#availability-action--observed-absence).

### Closing

- Escape closes the modal.
- The close button closes the modal.
- Backdrop click does **not** close it.
- Closing restores the callback URL and the previous scroll position.
  - Example: after closing at the `Sandwiches` section, the URL returned to
    `/menu/section/sandwiches?sectionId=<sandwiches>` and `scrollY` returned to
    `592`.
- Closing does not add a history entry.

### Direct deep link

Navigating directly to `/menu/picker/<id>` without a `callbackUrl` still
renders the modal, but over a neutral `bg-surface` fallback page rather than the
menu route. The reference does not show a standalone picker page.

Screenshot: `screenshots/reference/menu-product-modal-direct-1440x900.png`

## Required behavior for the local implementation

### 1. Route-backed modal

The modal must be tied to the `/menu/picker/[productId]` route so that:

- The URL is shareable.
- Browser back closes the modal.
- A direct visit still renders the product detail.
- The menu page behind the modal keeps its state and scroll position.

The implemented Next.js App Router approach:

- `app/menu/layout.tsx` renders `{children}` and a `modal` slot.
- `app/menu/@modal/default.tsx` returns `null`.
- `app/menu/@modal/(.)picker/[productId]/page.tsx` renders the modal for soft
  navigation.
- `app/menu/picker/[productId]/page.tsx` is the direct-visit fallback with a
  neutral `bg-surface` background.

The bundled Next.js 16 docs were checked before implementation. With
`cacheComponents: true`, both async pages need a `Suspense` boundary around
`params`/`searchParams` access or the production build fails. No alternative
client-only modal was needed.

### 2. Preserve the background

- The current menu section page must remain rendered behind the modal.
- Apply a fixed scrim (`rgba(98, 96, 96, 0.6)` is the reference value).
- Blur the background surface (approximately `blur(2px)`).
- Lock body scroll while the modal is open.
- Do not replace the page with an abstract full-screen background.

### 3. Callback URL and scroll restoration

- When opening from a section, include the current path and query as
  `callbackUrl`:
  `/menu/picker/classic-sandwich?callbackUrl=%2Fmenu%2Fsection%2Fsandwiches%3FsectionId%3Dsandwiches`
- On close (Escape, close button, or browser back), return to that URL.
- Restore the scroll position to the section that was active.
- Return focus to the product card that opened the modal.

### 4. Accessibility

- `role="dialog"` and `aria-modal="true"`.
- Label the dialog with the product title (`aria-labelledby`).
- Focus the modal when it opens; trap focus inside it.
- Escape closes.
- Close button has a descriptive `aria-label` (reference: `Close Window`).
- Restore focus on close.
- Do not make backdrop click the only close mechanism; the reference does not
  close on backdrop click.

### 5. Styling

- Desktop modal radius: `16px` (acceptable); if applying the new 4/8 radius
  scale, `8px` is acceptable for the modal card.
- Mobile modal: full-width bottom sheet with `16px 16px 0 0` top corners.
- Close button: `36x36px`, radius `12px` (or `8px` per the new scale), light
  neutral background, Material `close` icon.
- Footer buttons: full-width pills, `24px` gap per the designer instruction.
- Use Google Material Symbols for the close icon (see
  [`../../foundation/frontend/ui-refinements.md`](../../foundation/frontend/ui-refinements.md)).

## Implemented components

- `MenuPickerModal` (client): owns dialog semantics, body scroll lock, focus
  trap, Escape handling, and close/restore behavior.
- `MenuPickerCard`: renders the existing picker content inside the modal shell.
- `MenuItemCard`: link includes the `callbackUrl` for the current section.
- No `useMenuPickerModal` hook was needed; the modal coordinates closing
  directly with the Next.js router.

The existing `AddToBagButton` and cart behavior were kept unchanged. The modal
is a presentation/routing change, not a cart change.

## Acceptance checklist

- [x] Clicking a product card opens a modal, not a standalone page.
- [x] The menu section page remains visible behind the modal.
- [x] The background is dimmed and blurred; no abstract full-screen background.
- [x] The URL changes to `/menu/picker/[productId]?callbackUrl=...`.
- [x] Browser back closes the modal and restores the menu section.
- [x] Escape closes the modal.
- [x] The close button closes the modal.
- [x] Backdrop click does not close the modal.
- [x] Body scroll is locked while open and restored on close.
- [x] Closing returns to the same section and scroll position.
- [x] Focus returns to the triggering product card.
- [x] Direct `/menu/picker/[productId]` renders the modal over a sensible
      default background.
- [x] Desktop and mobile modal dimensions match the reference guidance.
- [x] Footer buttons use the requested `24px` spacing.
- [x] Material `close` icon is used.

## Out of scope / unknown

- Real ordering, payment, and availability behavior remain out of scope.
- Product option groups/modifiers are not modeled in the current mock data.
- The exact focus-trap implementation was not inspected in the reference; the
  local implementation traps Tab focus inside the dialog and restores focus on
  close.
- The reference uses opaque product ids; local ids are readable slugs.
- The primary CTA remains the existing `Add to bag` label and `48px` pill; the
  reference uses `Start Order` at `40px`. Modal height is content-driven, so
  the `1440`/`1920` heights are shorter than the reference captures.
