# Rewards Sections, Interactions, and Animation Evidence

## Evidence

- Parent route: `https://www.popeyes.com/rewards`.
- Embedded campaign route: `https://campaign.popeyes.com/rewards`.
- Playwright CLI session: `popeyes`.
- Viewports: `1440x900` and `390x844`.
- Screenshots:
  - `screenshots/reference/rewards-desktop-top-1440x900.png`
  - `screenshots/reference/rewards-campaign-hero-desktop-1440x900.png`
  - `screenshots/reference/rewards-freebies-vertical-desktop-1440x900.png`
  - `screenshots/reference/rewards-points-first-sticky-desktop-1440x900.png`
  - `screenshots/reference/rewards-points-fourth-sticky-desktop-1440x900.png`
  - `screenshots/reference/rewards-freebies-mobile-slide2-390x844.png`
  - `screenshots/reference/rewards-points-sticky-mobile-390x844.png`
- Detailed motion notes:
  [`../../../reference/animations.md`](../../../reference/animations.md).

## Page structure — observed

1. Hero acquisition banner.
   - `Get more of the food you love for FREE`
   - `Earn 10 points for every $1 you spend`
   - animate on load; see animation notes.
2. Freebies section (`#freebies`).
   - `Feeling the love? Us too! FREE treat on us now`
   - `with $5 minimum purchase`
   - Items: `Cinnamon Apple Pie`, `Small Drink`, `Regular Side`; each `FREE`.
3. Points section (`#rewards`).
   - `$1 =`, `10 Points`
   - `Dig in and let the rewards roll in!`
   - sticky card-stack scroll effect.
4. FAQ section.
   - Tabs: `General`, `Earning`, `Point Balances`, `Redemptions`.
   - Accordion-style questions inside each panel.

## Freebies behavior

Desktop is a vertical single-column stack inside a `1100px` maximum-width
container. Sampled freebie cards remained at identity transform/opacity
`1`, so no card reveal animation was observed on desktop.

At `390x844`, the vertical grid is hidden and a Webflow carousel is shown:

- `carousel` region.
- `previous slide` / `next slide` buttons.
- Slide indicators: `Show slide 1 of 3`, `Show slide 2 of 3`,
  `Show slide 3 of 3`.
- Slide labels: `1 of 3`, `2 of 3`, `3 of 3`.
- Next from slide one moved the track to
  `matrix(1, 0, 0, 1, -390, 0)` and exposed slide two.
- `.my-container.freebie` has a `600px` minimum height at this width.

## Points sticky stack

The orange background is continuous and sampled as `rgb(235, 115, 0)`.
Desktop cards use staggered sticky offsets (`150px`, `165px`, `180px`, `195px`)
and `400px` width. Mobile offsets change to `131px`, `139px`, `148px`, `157px`,
and `9px`, with `90%` width and `12px` radius.

Observed scroll sequence:

- Later cards move upward into the sticky zone.
- The active card is full size and full brightness.
- Earlier cards remain behind it, progressively scaled down and dimmed.
- Observed values include `scale(0.9)/brightness(0.9)`,
  `scale(0.8)/brightness(0.9)`, `scale(0.7)/brightness(0.8)`, and
  `scale(0.6)/brightness(0.7)`.
- `.features-left` copy is sticky at `150px` on desktop and `0` on mobile.
- `.features-right` uses `top:-38px` at mobile width.

Do not treat the exact easing as documented; only the observed states and
relative ordering are verified.

## FAQ behavior

- Clicking a tab changes the selected tab and swaps the panel content.
- `Redemptions` was selected in one reload capture; other tabs were then
  activated successfully.
- Each panel contains `<h4>` accordion triggers with adjacent paragraph bodies.
- A tested Earning accordion paragraph stayed `32px` high before and after the
  click, so a desktop height animation was not confirmed.

## Local implementation

The local `/rewards` implementation now covers the documented section behavior:

- Hero heading/support/CTA entrance and five coin settle animations use CSS
  keyframes in `frontend/app/globals.css`. The relative stagger follows the
  measured 32px/42px/57px offsets.
- Freebies render as a single-column stack at `md` and above. Below `md`, the
  same three cards become a three-slide carousel with `Previous slide`,
  `Next slide`, `Show slide N of 3` indicators, and an `N of 3` label.
- The points section uses a continuous orange field, sticky left copy, and
  layered sticky cards. The active card is full scale/brightness; earlier cards
  step through the observed `0.9/0.9`, `0.8/0.9`, `0.7/0.8`, and `0.6/0.7`
  states. `useRewardsStack` derives the active index from card positions on
  scroll/resize.
- FAQ categories are `General`, `Earning`, `Point Balances`, and `Redemptions`.
  Each tab panel keeps the native disclosure items.

`prefers-reduced-motion: reduce` disables animation, restores the freebies
transition to static content, and converts the sticky card stack into a normal
vertical list. Original `FoodIllustration` assets are used; no licensed
campaign assets are copied.

Motion Brew MCP was queried as requested. No exact on-load hero entrance or
fixed-background sticky card-stack component was returned by the searches
documented in [`../../../reference/animations.md`](../../../reference/animations.md).
Adopting the closest component would have added runtime dependencies without
matching the observed interaction, so the implemented behavior uses local CSS
and a small hook.

## Confidence

- **Observed:** section order, copy, sticky measurements, carousel controls,
  and FAQ tab labels.
- **Inferred:** implementation intent behind the sticky stack and animation
  easing.
- **Unknown:** exact production trigger thresholds and reduced-motion behavior.
