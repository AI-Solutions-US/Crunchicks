# Cross-Cutting UI Refinements

## Status

Implemented across the menu, offers, rewards, and shared storefront UI. The
rules below remain the source of truth for future work.

## Implementation notes

- `MenuSectionNav` uses `hover:bg-white` on the light `bg-surface` page and
  `bg-primary text-white` with `aria-current` for the selected row. This gives
  hover a lighter raise and selected a deeper contrast, per the designer’s
  instruction.
- `Icon.tsx` now uses filled Google Material Symbols SVG paths. Call sites are
  unchanged; `strokeWidth` remains accepted but has no visual effect.
- Card/surface radius uses `rounded-lg` (`8px`). The offer card follows this;
  offer CTA buttons use `rounded` (`4px`). The modal uses `16px` as a
  documented large-surface exception.
- The product modal footer uses a `24px` stacked-button gap.
- No new icon or UI dependency was added.

## Applied design rules

The rules below apply across the menu, offers, rewards, and shared storefront UI.
Feature-specific details live in the relevant feature documents.

## 1. Interactive states for menu navigation

The designer wants a clear difference between “this is clickable” and “this is
selected”.

### Hover

- Use a light neutral surface so the row looks interactive.
- Reference hover/active surface: `#f5f1ef` (local `bg-surface` is `#f5f3f0`).
- Text remains the primary text color.
- Add a short transition (`transition-colors`, about `150ms`).
- Keep `cursor: pointer`.

### Selected

- Use a visibly **deeper** surface than hover. Do not use the same light
  surface for hover and selected.
- Recommended options:
  - `bg-primary text-white` (dark neutral; strongest contrast and the safest
    default), or
  - `bg-brand/15 text-brand-dark` (deeper brand tint; keeps the brand cue while
    preserving readable text), or
  - `bg-brand-dark text-white` if a solid orange is required, but verify the
    contrast ratio for the label size.
- Avoid `bg-brand text-white` for small labels: the local brand orange
  (`#f47b20`) does not provide enough contrast against white for normal-size
  text. Use a darker orange or dark text instead.
- Keep the label bold and add `aria-current="true"` (or `aria-selected` for
  tabs).
- Optional: a `3px` left indicator in brand orange for an extra selected cue.
- Preserve the reference geometry:
  - Height `44px`
  - Radius `8px`
  - Item gap `8px`
  - Icon/illustration about `53x40px` with `4px` radius

This intentionally differs from the reference, which uses the same light
beige for hover and selected. The designer’s instruction takes precedence.

## 2. Google Material icons

Use the Google Material Symbols icon set instead of the current custom SVG
paths.

### Preferred implementation

Replace the path data inside the existing
`frontend/src/components/shared/Icon.tsx` with the corresponding Material
Symbols SVG paths. Keep the existing `Icon` component API (`name`,
`className`, `strokeWidth`) so call sites do not change.

- Material Symbols are available under the Apache 2.0 license.
- Inline SVG keeps icons crisp, themeable with `currentColor`, and avoids a
  runtime font request.
- Use `fill="currentColor"` for Material filled icons, or the outlined paths
  for a lighter look. Do not mix filled and outlined styles arbitrarily.

### Alternative

Load the Material Symbols Outlined font:

```html
<link
  rel="stylesheet"
  href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
/>
```

Then render:

```tsx
<span className="material-symbols-outlined" aria-hidden="true">close</span>
```

If using `next/font/google`, verify that the installed Next.js version exposes
the Material Symbols family before relying on it. Do not add a new dependency
for icons.

### Name mapping

| Current `Icon` name | Material Symbols name |
|---|---|
| `bag` | `shopping_bag` |
| `home` | `home` |
| `offers` | `local_offer` |
| `menu` | `restaurant_menu` |
| `rewards` | `redeem` |
| `location` | `location_on` |
| `delivery` | `delivery_dining` |
| `search` | `search` |
| `target` | `my_location` |
| `close` | `close` |
| `chevron-left` | `chevron_left` |
| `chevron-right` | `chevron_right` |
| `chevron-down` | `expand_more` |
| `plus` | `add` |
| `minus` | `remove` |
| `check` | `check` |
| `star` | `star` |
| `heart` | `favorite` |

Use `aria-hidden="true"` on decorative icons and an accessible label on
icon-only buttons.

## 3. Border radius scale

The designer prefers `4px` or `8px` depending on size; other values are allowed
when a larger surface benefits from them.

| Token / use | Radius |
|---|---|
| Tags, chips, small buttons, inputs, compact controls | `4px` |
| Cards, sidebar items, image containers, standard modals | `8px` |
| Reference offer card / close button (optional medium surface) | `12px` |
| Reference large modal (optional large surface) | `16px` |
| Pill CTAs and pill filters | `9999px` |

Rules:

- Default to `4px` for small elements and `8px` for cards/surfaces.
- Do not mix `12px` and `16px` arbitrarily; use them only for the documented
  large-surface exceptions.
- Keep pill buttons fully rounded.
- When changing a radius, check the nested elements (badges inside cards,
  images inside cards) so corners do not clip incorrectly.

## 4. Spacing between buttons

- Stacked buttons: `24px` gap (designer instruction).
  - Applies to modal footers, stacked CTAs, and any vertical button group.
  - The reference modal uses `12px`; the designer’s `24px` value takes
    precedence.
- Inline button groups: `12px`–`16px`.
- Card grid gaps: `12px`–`16px` (reference offers use `12px`; the local offers
  grid uses `16px`; either is acceptable, but be consistent).
- Sidebar item gap: `8px`.
- Section vertical rhythm: `32px`–`48px` between major sections.

## 5. Application notes

- Prefer existing semantic tokens (`bg-surface`, `text-primary`, `bg-brand`,
  `border-border`) over new arbitrary colors.
- Keep visible focus states; the global `:focus-visible` ring is already
  defined and should not be removed.
- Do not change typography or brand colors as part of these refinements unless
  a feature document explicitly requires it.
- Verify hover, selected, focus, and disabled states on desktop and mobile.

## Acceptance checklist

- [x] Menu rows have a light hover state and a visibly deeper selected state.
- [x] Selected rows expose `aria-current`/`aria-selected`.
- [x] Selected-state text meets contrast requirements (do not pair white text
      with the light brand orange).
- [x] Icons come from Google Material Symbols (inline SVG or the official
      font), not the old custom paths.
- [x] Icon-only buttons have accessible labels.
- [x] Small elements use `4px` radius; cards use `8px` (or documented
      exceptions).
- [x] Pill CTAs remain fully rounded.
- [x] Stacked buttons use `24px` spacing.
- [x] Focus states remain visible.
- [x] No new icon or UI dependency was added.

## Out of scope / unknown

- The exact brand-approved icon weight/fill settings were not measured.
- The reference uses licensed fonts and photography; those remain outside this
  refinement.
- The selected menu row uses `bg-primary text-white`; this was chosen over
  `bg-brand` to satisfy contrast requirements.
