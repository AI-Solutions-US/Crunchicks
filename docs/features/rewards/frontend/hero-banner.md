# Rewards Hero Banner Height

## Status

Implemented in the local frontend. The reference measurements below remain the
authoritative visual evidence.

## Implementation

`RewardsPresenter` now renders:

```tsx
<section className="relative flex min-h-[520px] items-center overflow-hidden bg-brand text-white md:min-h-[640px] lg:min-h-[794px]"
  style={{ background: "radial-gradient(circle at 28% 18%, #ff9d4d 0%, var(--brand) 48%, var(--brand-dark) 100%)" }}>
```

Content uses `py-16` / `py-20`, a `max-w-[1200px]` grid, the headline
“Get more of the food you love for FREE”, the support line “Earn 10 points for
every $1 you spend”, and a white pill `Sign Up` button. The illustration area
uses `min-h-[320px] md:min-h-[420px] lg:min-h-[520px]`.

Browser verification at `1920x900`: hero height `794px`, starting at `y=148`
below the local rewards sub-navigation and extending to `y=942`. The local
sub-navigation is taller than the reference’s, so the hero starts lower; its
height matches the measured reference target.

## Summary

The reference rewards hero is a large, full-bleed campaign banner. The earlier
local hero was much shorter and felt like a compact promo strip. The local hero
is now a tall acquisition banner with vertically centered content and the
campaign artwork filling the available space.

## Observed reference

Reference capture: `screenshots/reference/rewards-desktop-1920x900.png`.

- The rewards sub-navigation ends around `y = 106`.
- The orange hero begins immediately below it and fills the rest of the
  `900px` viewport (about `794px` visible) and continues below the fold.
- The hero is full-width and edge-to-edge.
- Content is left-aligned inside a wide container:
  - Script `Rewards` lockup.
  - Large headline: “Get more of the food you love for FREE”.
  - Supporting line: “Earn 10 points for every $1 you spend”.
  - White pill `Sign Up` button.
- Decorative rings and a photographic food/people collage fill the right and
  bottom of the banner.
- The reference hero is clearly much taller than the local `~336px` hero
  captured in `screenshots/local/rewards-desktop-1920x900.png`.

The live reference page was inspected while its client content was still in a
loading skeleton, so the exact final pixel height could not be measured. The
capture above is the authoritative visual evidence for the height target.

## Implemented changes and targets

### Desktop

- Implemented minimum height: `lg:min-h-[794px]`, within the observed
  `700px`–`800px` target.
- The hero starts directly below the rewards sub-navigation.
- Content is vertically centered using flex/grid alignment and `py-16` /
  `py-20`.
- The illustration container grows with the hero rather than using a fixed
  small height.

### Tablet

- Implemented minimum height: `md:min-h-[640px]`, within the observed
  `560px`–`640px` target.
- The two-column composition is preserved at `md`.

### Mobile

- Implemented minimum height: `min-h-[520px]`, within the observed
  `480px`–`560px` target.
- Copy, CTA, and artwork stack vertically; the `Sign Up` CTA remains visible
  above the fold.
- The artwork container uses `min-h-[320px]` instead of the earlier fixed
  `230px` area.

### Styling

- Keep the hero full-bleed; do not add a border radius to the section itself.
- Internal cards/illustration containers may use `8px` radius.
- Use the existing brand orange/cream tokens; do not invent new brand colors.
  If white-on-brand contrast is borderline for the headline, use `brand-dark`
  or a subtle dark overlay; keep the headline large and bold.
- If icons are added (e.g. points/rewards), use Google Material Symbols.
- Keep the sub-navigation height and sticky behavior consistent with the
  current implementation.

## Implementation detail

The compact hero wrapper was replaced with:

```tsx
<section className="relative flex min-h-[520px] items-center overflow-hidden bg-brand text-white md:min-h-[640px] lg:min-h-[794px]"
  style={{ background: "radial-gradient(circle at 28% 18%, #ff9d4d 0%, var(--brand) 48%, var(--brand-dark) 100%)" }}>
  <div className="relative mx-auto grid w-full max-w-[1200px] items-center gap-8 px-5 py-16 md:grid-cols-[1.1fr_0.9fr] md:px-8 md:py-20">
```

The artwork container uses responsive minimum heights
(`min-h-[320px] md:min-h-[420px] lg:min-h-[520px]`) so it fills the taller hero.

## Acceptance checklist

- [x] The desktop hero is `794px` at `lg`, visibly taller than the earlier
      `~336px` banner.
- [x] The hero fills the area below the rewards sub-navigation like the
      reference.
- [x] Content is vertically centered and the CTA remains visible.
- [x] The artwork scales/crops without distortion.
- [x] Tablet and mobile heroes remain tall enough to feel like campaign
      banners, not compact strips.
- [x] The sub-navigation and simulated sign-in behavior are unchanged; the
      copy was updated to the observed reference labels.
- [x] No licensed assets were introduced; the gradient uses brand tokens plus
      one decorative highlight.

## Out of scope / unknown

- The exact final reference height was not measurable because the live page
  stayed in a loading skeleton during inspection.
- The reference uses licensed campaign photography; the local project should
  continue using its original illustration/asset strategy.
