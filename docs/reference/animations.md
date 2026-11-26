# Reference Animations and Motion Component Notes

## Scope and evidence

This document records animation behavior observed on the Popeyes reference used
by this reconstruction project. The `/rewards` page is an embedded campaign:
`https://www.popeyes.com/rewards` hosts an iframe pointing to
`https://campaign.popeyes.com/rewards`.

Observation conditions:

- Playwright CLI session: `popeyes`.
- Viewports: desktop `1440x900`, mobile `390x844`.
- Main campaign stylesheet:
  `https://cdn.prod.website-files.com/630d2d7e41904480210dc47a/css/popeyes-mainsite.shared.65a9782d47f73a023d28ebf6.f9fbb0135.css`.
- No GSAP usage was found in the downloaded main campaign scripts. The observed
  motion is Webflow interaction/style driven plus CSS sticky positioning. Treat
  this as evidence of visible behavior, not as a claim about the source
  framework.

Screenshots are listed in
[`sections-and-animations.md`](../features/rewards/frontend/sections-and-animations.md).

## Hero entrance motion — observed

The rewards campaign hero animates once on page load.

Measured desktop elements and approximate values:

| Element | Initial inline state | Final state |
|---|---|---|
| `.hero.section.default` heading | `translateY(32px)`, `opacity:0` | `translateY(0)`, `opacity:1` |
| `.header-4.section.default` support line | `translateY(42px)`, `opacity:0` | `translateY(4px)`, `opacity:1` |
| `.div-block-5` CTA block | `translateY(57px)`, `opacity:0` | `translateY(0)`, `opacity:1` |
| `.coin-1` | `translateY(-11px)`, `opacity:0` | about `translateY(50px)`, `opacity:0.75`, rotated |
| `.coin-2` | `translateY(0)`, `opacity:0` | about `translateY(34px)`, `opacity:0.30`, rotated |
| `.coin-3` | `translateY(-50px)`, `opacity:0` | about `translateY(27px)`, `opacity:0.75`, rotated |
| `.coin-4` | `translateY(-88px)`, `opacity:0` | about `translateY(27px)`, `opacity:0.75`, rotated |
| `.coin-5` | `translateY(-34px)`, `opacity:0` | about `translateY(65px)`, `opacity:0.30`, rotated |

Observed timeline after reload: around `170ms` values were near zero, around
`324ms` the fade/slide was partly complete, by about `592ms` most elements were
visible, and by about `1008ms` the entrance had settled.

Implementation notes:

- This is an entrance animation, not a repeated scroll animation.
- Respect `prefers-reduced-motion: reduce` by showing final states immediately.
- Preserve the relative stagger: heading first, support line next, CTA last;
  coins settle in parallel.

## Freebies section — observed

- Section: `#freebies`.
- Desktop background is `var(--secondary--fresh-white)`.
- Desktop padding is `100px` top/bottom; at widths of at least `1920px` it is
  `120px`.
- Desktop `.my-container.freebie` has a maximum width of `1100px`.
- Desktop `.grid` is a visible single-column stack. Cards observed in order:
  `Cinnamon Apple Pie`, `Small Drink`, `Regular Side`; each shows `FREE`.
- Sampled card transforms/opacity at multiple scroll positions stayed at
  identity / opacity `1`; no scroll-triggered reveal was observed on these
  cards.
- Mobile `.grid` is `display:none` and `.slider-2` is `display:block`. The
  same content becomes a three-slide Webflow carousel with `previous slide`,
  `next slide`, and `Show slide N of 3` controls.
- Clicking next applied `matrix(1, 0, 0, 1, -390, 0)` to the slide track at
  `390x844`.

## Points sticky card stack — observed

- Section: `#rewards`.
- Background remains a fixed orange field, sampled as `rgb(235, 115, 0)`.
- Left copy is sticky on desktop (`top:150px`) and on mobile (`top:0`).
- Desktop card offsets and widths:

  | Card class | Desktop sticky top | Width |
  |---|---:|---:|
  | `.features-card.first` | `150px` | `400px` |
  | `.features-card.second` | `165px` | `400px` |
  | `.features-card.third` | `180px` | `400px` |
  | `.features-card.fourth` | `195px` | `400px` |
  | `.features-card.fith` | not separately sampled | `400px` |

  The `fith` spelling is present in the reference class name.

- Mobile card offsets differ: `131px`, `139px`, `148px`, `157px`, and `9px`;
  cards are about `90%` width with `12px` radius. `.features-right` uses
  `top:-38px`.
- As the next card reaches the sticky area, earlier cards scale down and dim
  while remaining layered behind it. Observed transform/brightness steps
  include:
  - active: `scale(1)`, `brightness(1)`
  - one behind: `scale(0.9)`, `brightness(0.9)`
  - two behind: `scale(0.8)`, `brightness(0.9)`
  - three behind: `scale(0.7)`, `brightness(0.8)`
  - four behind: `scale(0.6)`, `brightness(0.7)`
- The apparent sequence is: cards translate upward into a fixed sticky zone,
  the newest card sits on top at full scale, and older cards progressively
  shrink/dim. Exact frame-by-frame easing was not measured.

Implementation notes:

- The visible effect can be reproduced with sticky positioning plus scroll-
  derived scale/filter values.
- Keep the background fixed and continuous; do not give each card a separate
  background.
- Provide reduced-motion behavior by showing the final stacked state or a
  simple static list.

## FAQ tabs and accordion — observed

- Tabs: `General`, `Earning`, `Point Balances`, `Redemptions`.
- Clicking a tab changes `aria-selected` and swaps the visible panel.
- Panel content contains accordion `<h4>` triggers and adjacent paragraphs.
- A tested Earning item, `How soon will my points show up?`, had a `32px`
  paragraph height before and after the click; no clear desktop height animation
  was observed in that test.
- Do not infer accordion animation behavior beyond what is visible in a given
  panel/state.

## Motion Brew MCP setup — observed from MCP

The user requested Motion Brew MCP for animations/components. The server is
available at `https://motion-brew.com/mcp`; no API key was required. It is a
Streamable HTTP JSON-RPC endpoint.

Initialization observed:

- Protocol version: `2025-11-25`.
- Server: `motion-brew`.
- Version: `0.1.9`.
- Capabilities include tools, resources, prompts, and completions.
- Tools: `search_components`, `list_components`, `get_component`,
  `get_install_plan`, `get_setup`.

Windows/PowerShell usage note:

- `Invoke-WebRequest` failed in this environment with
  `Windows PowerShell is in NonInteractive mode. Read and Prompt functionality is not available.`
- Inline JSON with `curl.exe` produced `HTTP/1.1 400 Bad Request` and
  `Parse error: Invalid JSON`.
- Writing the JSON-RPC payload to a file and using `--data-binary @file` worked,
  for example:

  ```powershell
  curl.exe -sS -X POST "https://motion-brew.com/mcp" `
    -H "Content-Type: application/json" `
    -H "Accept: application/json, text/event-stream" `
    --data-binary "@C:\Users\ahmed\AppData\Local\Temp\opencode\motion-get-setup.json"
  ```

Project setup returned by `get_setup`:

- React `18` or `19`.
- Tailwind CSS v4 with `@import "tailwindcss";`.
- Add a Tailwind `@source` line if component files live outside the default
  scan scope.
- Install shared runtime deps with `npm i motion clsx tailwind-merge`.
- Components are self-contained `.tsx` files with `"use client"`.
- Components honour `prefers-reduced-motion`.
- For dark-class variants such as profile menu, Tailwind needs
  `@custom-variant dark (&:where(.dark, .dark *));`.
- Preserve the MIT notice for lucide-animated-derived components.

Relevant MCP query results:

- `list_components {"trigger":"scroll"}` returned `3`: `depth-carousel`,
  `pixel-scroll`, `spatial-gallery`.
- `list_components {"trigger":"in-view"}` returned `48`; examples include
  `activity-grid`, `annotation-text`, `aura-card`, and `bill-list`.
- `search_components "animated number counter points"` returned
  `device-traffic`, `recap-card`, `channel-mix`, `rolling-stepper`, and
  `growth-stream`.
- `search_components "vertical card stack scroll animation cards slide upward background fixed sticky"` returned
  `metal-card-stack`, `rolling-card-stack`, `pixel-feature-card`,
  `contour-feature-card`, `particle-card`, and `contact-card`.
- `list_components {"trigger":"in view"}` is invalid; valid triggers are
  `"hover" | "press" | "drag" | "scroll" | "type" | "in-view" | "timeline"`.

No exact Motion Brew equivalent of the reference’s sticky scroll card stack was
identified from those searches. The closest candidates are scroll-driven card
effects (`pixel-scroll`, `spatial-gallery`), in-view reveals, and drag-driven
card stacks (`rolling-card-stack`, `metal-card-stack`). No `get_component` call
was made because none of those candidates matched the observed fixed-background
sticky sequence closely enough to justify adding `motion`, `clsx`, and
`tailwind-merge`.

Implementation outcome: `/rewards` uses local CSS keyframes for the hero
entrance and CSS scroll-derived transforms for the sticky stack, with
`prefers-reduced-motion: reduce` support. See
[`../features/rewards/frontend/sections-and-animations.md`](../features/rewards/frontend/sections-and-animations.md).

## Confidence and unknowns

- **Observed:** entrance states, freebies layout/slider behavior, sticky offsets,
  scale/brightness values, FAQ tab labels, and Motion Brew MCP responses.
- **Inferred:** the intended easing curves and exact event thresholds for the
  sticky stack; recommended component mapping.
- **Unknown:** exact source framework interactions, production reduced-motion
  behavior, and which Motion Brew component would produce pixel-identical
  output.
