# Offer Card Visual Refinements

## Status

Implemented in the local frontend. The measurements below remain the reference
evidence.

## Implementation

`OfferCard` now renders the `FoodIllustration` container as the first child and
overlays tags with an absolutely positioned stack at `left-0 top-0`. Tags use
the documented `--offer-teal` token (`#01847E`), `12px` bold uppercase text,
`px-2 py-0.5`, and `rounded-br-[5px]`. The card uses `rounded-lg` (`8px`) and the
CTA uses `rounded` (`4px`) with background `#1f1f1f`.

`Offer` has both `badges?: string[]` and legacy `badge?: string`; the card
normalizes them with
`const tags = offer.badges ?? (offer.badge ? [offer.badge] : [])`. The local
cards are taller than the reference capture because the mock titles and
descriptions wrap more, but the structure, tag overlay, radius, and CTA styling
match the documented direction. No new icon was added to the offer CTA, so the
Material Symbols requirement is satisfied vacuously for this component.

## Summary

The offer card currently reads as:

1. `WELCOME DEAL` tag above the artwork.
2. Food artwork below it.
3. Title, description, and CTA.

The designer wants the card to read as:

1. Food artwork at the top of the card.
2. Offer tags stacked **on top of the artwork** at its top edge.
3. Title, description, and CTA below.

The image must be the first visual element; tags must not reserve a separate
row above it.

## Observed reference measurements

Captured at `https://www.popeyes.com/offers` (`1440x900`).

| Element | Reference value |
|---|---|
| Offer card | `267x232px`, radius `12px`, `overflow: hidden` |
| Card shadow | `0 1px 4px rgba(31, 31, 31, 0.1)` |
| Card padding | `16px` (inferred from the `235px` artwork width inside the `267px` card) |
| Grid | 4 columns at `1440`, `12px` column and row gaps |
| Artwork area | approximately `235x102px` inside the card padding |
| Offer title | `14px` / `18px`, weight `700` |
| CTA (`Pick Up`) | `44x24px`, background `#1f1f1f`, radius `4px`, `12px` text |
| `WELCOME DEAL` badge | `107x21px`, background `#01847E`, white text, `12px` weight `700`, padding `2px 8px`, radius `0 0 5px` |
| Badge position | flush with the card's top-left corner, overlapping the top of the artwork area |

Screenshot: `screenshots/reference/offers-badge-overlay-1440x900.png`

The reference badge is attached to the top-left of the card and visually sits
at the top of the image area. It does not occupy a separate full-width row.

## Required changes

### 1. Image-first card structure

- Render the artwork/illustration container as the first child of the card.
- It should sit at the top of the card and span the full card width.
- Do not render the badge/tag in normal document flow before the image.
- Remove any top padding or margin that creates a visible tag strip above the
  image.

Recommended structure:

```tsx
<article className="relative overflow-hidden rounded-lg bg-white ...">
  <div className="relative">
    <FoodIllustration ... />
    <div className="absolute left-0 top-0 z-10 flex flex-col gap-1">
      {tags.map((tag) => (
        <span className="...">{tag}</span>
      ))}
    </div>
  </div>
  <div className="...">
    {/* title, description, price, CTA */}
  </div>
</article>
```

### 2. Stacked tags over the image

- Support one or more tags. Replace the single `badge?: string` assumption
  with a list, e.g. `badges?: string[]` or `tags?: string[]`.
- Render the tags in a vertical stack at the top-left of the image.
- Gap between tags: `4px`–`8px`.
- Tag styling:
  - Background `#01847E` (existing `teal` token is `#007a76`; use the closest
    brand-safe token or add a documented token).
  - White text, `12px`, weight `700`, uppercase.
  - Padding `2px 8px`.
  - Radius `4px` for a standalone tag, or `0 0 5px` for a tag flush with the
    card corner (reference).
  - Inset from the image edge: either flush `left-0 top-0` (reference) or
    `left-2 top-2` for a floating look. Pick one and apply consistently.
- Ensure tags remain readable over light artwork; a subtle shadow is
  acceptable if needed.

### 3. Radius scale

Use the cross-cutting scale in
[`../../foundation/frontend/ui-refinements.md`](../../foundation/frontend/ui-refinements.md):

- `4px`: tags, chips, small buttons, compact controls.
- `8px`: cards, inputs, sidebar items.
- `12px`/`16px`: allowed only for large surfaces if preferred; the reference
  offer card uses `12px`.
- `9999px`: pill CTAs.

The current local card uses `rounded-lg` (`8px`), which is acceptable. Do not
mix `12px` and `16px` arbitrarily.

### 4. Spacing

- Grid gaps: `12px`–`16px`; the reference uses `12px`.
- If buttons are stacked vertically, use `24px` between them (designer
  instruction).
- Inline button groups: `12px`–`16px`.
- Keep the title/description/price/CTA rhythm consistent across cards.

### 5. Icons

- Use Google Material Symbols for any icon inside a tag or CTA
  (e.g. `local_offer`, `sell`, `arrow_forward`).
- Do not add custom SVG icons for these controls.
- See the mapping in
  [`../../foundation/frontend/ui-refinements.md`](../../foundation/frontend/ui-refinements.md).

## Data and type changes

Implemented type:

```ts
export type Offer = {
  id: string;
  category: string;
  badge?: string; // legacy single-tag compatibility
  badges?: string[];
  // ...
};
```

`OfferCard` normalizes the two fields with
`const tags = offer.badges ?? (offer.badge ? [offer.badge] : [])`. Mock data can
carry multiple tags when needed.

## Acceptance checklist

- [x] The artwork is the first visual element in every offer card.
- [x] Tags overlay the top of the artwork, not a separate row above it.
- [x] Multiple tags stack vertically with a `4px`–`8px` gap.
- [x] Tags are readable and do not cover important artwork.
- [x] Card radius is `8px` (or `12px` if matching the reference exactly).
- [x] Tag/button radius is `4px`; pill CTAs remain fully rounded.
- [x] Stacked buttons use `24px` spacing.
- [x] Any new icons use Google Material Symbols.
- [x] Desktop and mobile card layouts remain stable.
- [x] The offers page header, sign-up banner, and promo-code entry are
      unchanged.

## Out of scope / unknown

- Real offer eligibility, pricing, and location gating remain out of scope.
- The exact reference tag color may be brand-owned; use the closest documented
  token unless a licensed value is approved.
- The reference uses a photographic artwork asset; the local project uses
  original illustrations.
