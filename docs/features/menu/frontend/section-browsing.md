# Menu Section Browsing (Single-Page Sections)

## Status

Implemented in the local frontend. The sections below retain the observed
reference evidence and the decisions that shaped the implementation.

## Implementation

The route `app/menu/section/[sectionId]/page.tsx` awaits `params`,
`searchParams`, and `getMenuSections()`, then passes `sections` plus
`searchParams.sectionId ?? sectionId` as `initialSectionId` to
`MenuSectionPresenter`. The presenter renders `LocationBanner` and
`MenuSectionBrowser`.

`MenuSectionBrowser` is the only client boundary for this feature. It owns:

- `activeId` / `activeIdRef` for the active section.
- A throttled scroll listener that selects the last section whose
  `getBoundingClientRect().top <= 120`, plus a bottom-of-page fallback.
- A 700ms scroll lock for navigation clicks, with `prefers-reduced-motion`
  producing an instant jump.
- Initial deep-link scrolling via `requestAnimationFrame` plus delayed retries
  at 150ms and 350ms to compensate for late layout shifts. It uses
  `window.scrollTo({ top: elementTop - 120, behavior: "auto" })` rather than
  `scrollIntoView`.
- `window.history.replaceState` URL sync guarded to `/menu/section/*`.

`MenuSectionNav` renders the desktop sidebar (`sticky top-28`) and the mobile
tab bar (`sticky top-16`). The mobile nav auto-centers the active tab with
`scrollTo` on `activeId` changes. `MenuSectionBlock` renders the anchor
(`menu-section-<id>`), an `h2`, the item grid, a bundle card, or an empty state.
`MenuItemCard` links to the picker with a `callbackUrl` for the active section.

Verified in the browser: 14 sections render on one route, route slugs and
`?sectionId` deep links land at the requested section with its heading at
`y=120`, scroll-spy updates both navs and the URL, mobile tabs remain sticky,
and closing a product modal restores the section URL.

## Summary

The reference menu section route is **not a filtered category page**. It renders
the entire menu as one long page, grouped into category sections. The left
category menu is a scroll navigator:

- Clicking a category scrolls to that section on the same page.
- The user can keep scrolling up or down into every other section.
- The active category follows the scroll position.
- The URL query string is updated to the active section so the view is
  shareable.

This replaced the earlier local behavior where `/menu/section/[sectionId]`
rendered only one category and the sidebar links navigated between routes.

## Observed reference behavior

Evidence captured at `https://www.popeyes.com/menu/section/sandwiches`.

| Observation | Result |
|---|---|
| Page body height | `9276px` at a `1280x720` viewport |
| Section headings present | `Limited Time Items`, `Sandwiches`, `Build Your Own Bundle`, `Signature Chicken`, `Tenders`, `Chicken Wraps`, `Wings`, `Seafood`, `Family Style Meals`, `Sides & Sweets`, `$5 Faves`, `Drinks`, `Kids Meals`, `Sauces` |
| Initial load without `?sectionId` | `scrollY = 0`; active item was `Limited Time Items` |
| Click `Sandwiches` in sidebar | `scrollY = 592`; `Sandwiches` heading landed at `y = 182`; URL became `?sectionId=<uuid>` |
| Scroll to `y = 2100` | Active item became `Tenders`; URL became `?sectionId=<tenders uuid>` |
| Deep link with `?sectionId=<sandwiches uuid>` | After hydration the page scrolled to `Sandwiches` (`scrollY = 592`, heading `y = 182`) |
| Click `Build Your Own Bundle` | Scrolled to the bundle section on the same page; it did **not** navigate to the bundle route |
| History length | Unchanged for both sidebar clicks and scroll-spy updates, so URL updates use replace semantics, not new history entries |

Screenshots:

- `screenshots/reference/menu-sections-all-desktop-1280x720.png`
- `screenshots/reference/menu-section-anchor-active-1280x720.png`
- `screenshots/reference/menu-sections-mobile-390x844.png`

## Required behavior for the local implementation

### 1. Render all sections on the route

`/menu/section/[sectionId]` must load every menu category and its items in the
document, in the same order as `menuCategories`:

1. Limited Time Items
2. Sandwiches
3. Build Your Own Bundle
4. Signature Chicken
5. Tenders
6. Chicken Wraps
7. Wings
8. Seafood
9. Family Style Meals
10. Sides & Sweets
11. Crunchicks Faves (`$5 Faves` in the reference)
12. Drinks
13. Kids Meals
14. Sauces

Each section should render:

- A stable DOM id/anchor (use the local category slug, e.g. `sandwiches`).
- A section heading (`h2`) matching the category name.
- The existing product-card grid for that category.
- An empty state if the category has no items, so the sidebar anchor still
  works.
- The bundle section content (`Build Your Own Bundle`) with links to
  `/menu/bundle/[bundleId]`.

The route param `[sectionId]` is the **initial scroll target**, not a content
filter.

### 2. Desktop category navigator

- Keep the existing sticky left rail (`248px` column, `sticky top-28`).
- Render every category as a button, not a navigation link, because clicking
  must scroll within the page.
- The `Full Menu` link continues to go to `/menu`.
- Hover: light neutral surface (`bg-surface` / `#f5f1ef`) with a short
  transition and `cursor: pointer`.
- Selected: a visibly deeper surface than hover, per the designer instruction.
  Recommended: `bg-primary text-white` (dark neutral), or
  `bg-brand/15 text-brand-dark` (deeper brand tint). If a solid orange is
  required, use `bg-brand-dark text-white` and verify contrast; avoid
  `bg-brand text-white` for small labels. Keep `aria-current="true"` on the
  selected item.
- Preserve the reference geometry:
  - Item width: `250px`
  - Item height: `44px`
  - Radius: `8px`
  - Item gap: `8px`
  - Icon/illustration: approximately `53x40px`, radius `4px`

### 3. Scroll-spy and URL synchronization

Use an `IntersectionObserver` (preferred) or a throttled scroll listener to
determine the section currently at the top of the content viewport.

- Update the active sidebar item.
- Update the URL to `?sectionId=<local-category-id>` using
  `router.replace(..., { scroll: false })` or `history.replaceState`.
- Do **not** push a new history entry for scroll-spy updates or sidebar clicks.
- Use the local readable slug (`sandwiches`) rather than the reference UUID.
- Ignore empty sections when deciding the active item, or keep the nearest
  preceding section active.

### 4. Deep links

- `/menu/section/sandwiches` should scroll to the `sandwiches` section after
  hydration.
- `/menu/section/sandwiches?sectionId=wings` should scroll to `wings`; the
  query param wins over the route slug.
- Unknown ids should fall back to the top of the menu without crashing.

The observed reference did not auto-scroll on `/menu/section/sandwiches`
without `?sectionId`; it started at the top. The local route slug is
human-readable, so using it as the initial target is the recommended local
behavior and is a deliberate improvement, not a reference contradiction.

### 5. Scroll offset

The sticky header and location banner must not cover the section heading.

- Reference heading top after scroll: `y = 182` at `1280x720`.
- Local header: `64px` mobile / `96px` desktop (`h-16` / `h-24`).
- Local location banner: approximately `76px` tall.
The implementation uses a `120px` offset, measured against the local sticky
header (`96px` desktop, `64px` mobile) rather than the non-sticky location
banner:

- Each section uses `scroll-mt-[120px]`.
- `SCROLL_OFFSET = 120` in `MenuSectionBrowser` is used for scroll-spy and
  deep-link scrolling.
- On mobile the sticky tab bar occupies roughly `40px` below the `64px` header,
  so the `120px` offset leaves about `16px` of breathing room above the heading.
- The initial deep-link scroll is reapplied after layout settles. A single
  `requestAnimationFrame` scroll landed too high because late layout shifts
  moved the section down by about `120px`.

The global `scroll-padding-top: 120px` remains for other in-page anchors and is
consistent with this section offset.

### 6. Mobile behavior

The reference hides the desktop sidebar and uses a horizontal category tab bar.

- Place a horizontally scrollable, sticky tab row below the `Full Menu` link.
  It sticks at `top-16` with a `bg-surface` backdrop so it remains usable while
  scrolling through sections.
- Each tab is a button with `padding: 0 12px`, height about `42px`, and a
  `3px` brand-orange underline on the active tab.
- Active tab text is bold; inactive tabs are normal weight.
- Tapping a tab scrolls to that section.
- Scroll-spy updates the active tab and the `?sectionId` query; the active tab
  is centered horizontally with `scrollTo` when `activeId` changes.
- Keep the existing mobile bottom navigation untouched.
- The horizontal scrollbar is hidden with the existing `hide-scrollbar` utility.

## Data and service changes

`getMenuSections()` is implemented in `menuService.ts` and returns an ordered
array of `{ category, items }`. `app/menu/section/[sectionId]/page.tsx` calls it
and passes the array to `MenuSectionPresenter`. The bundle category is included
as a section with empty `items`; `MenuSectionBlock` renders the bundle card for
it. `getMenuSection(sectionId)` remains available for compatibility.

## Implemented components

- `MenuSectionNav` (client): desktop sidebar + sticky mobile tab bar; props
  `categories`, `activeId`, `onSelect`.
- `MenuSectionBlock`: section wrapper with `id`, `h2`, items, bundle card, and
  empty state.
- `MenuSectionBrowser` (client): maps sections and owns active id,
  scroll-to-section, deep-link scrolling, and query-string synchronization.
- `MenuItemCard`: keeps the visual card and opens the route-backed product
  modal described in [`product-modal.md`](./product-modal.md).

## Accessibility

- The category rail should be a `nav` with an accessible name
  (`aria-label="Menu categories"`).
- Use `aria-current="true"` or `aria-selected` for the active category.
- Buttons must be keyboard-focusable and activate on Enter/Space.
- Smooth scrolling should respect `prefers-reduced-motion`.
- The section headings should be real headings and should be reachable by
  keyboard/screen-reader navigation.

## Acceptance checklist

- [x] `/menu/section/sandwiches` renders every category section, not only
      sandwiches.
- [x] The user can scroll from the first section to the last without leaving
      the page.
- [x] Clicking a desktop sidebar item scrolls to the matching section.
- [x] Clicking a mobile tab scrolls to the matching section.
- [x] The active item updates while scrolling.
- [x] The URL updates to `?sectionId=<slug>` without adding history entries.
- [x] A deep link with `?sectionId` opens at the matching section.
- [x] Closing a product modal returns to the same section and scroll position.
- [x] Empty sections still have a working anchor.
- [x] `Full Menu` still goes to `/menu`.
- [x] Desktop and mobile layouts match the reference screenshots.

## Out of scope / unknown

- The reference uses opaque UUIDs in `sectionId`; the local implementation
  uses readable slugs.
- Exact reference scroll-spy thresholds and observer root margins were not
  measured. The local implementation uses a `120px` top threshold and a rAF
  scroll listener.
- The reference did not auto-scroll on `/menu/section/sandwiches` without
  `?sectionId`; local route-slug scrolling is a deliberate UX decision and was
  verified in the browser.
- Smooth scrolling is implemented for nav clicks with a 700ms lock; deep links
  use an instant jump. `prefers-reduced-motion` disables smooth scrolling.
- The location banner is not sticky, so the scroll offset is based on the
  sticky header and mobile tab bar rather than the banner height.
