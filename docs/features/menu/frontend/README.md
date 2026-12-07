# Menu Frontend

## Scope

The menu feature implements reference-aligned browsing:

- Menu landing page with location banner and promotional rail
- Category grid that switches to a compact list on mobile
- Single-page menu section browsing: one route renders every category, and the
  desktop sidebar / mobile tab bar scroll to sections while following the
  scroll position
- Route-backed product detail modal over the current section page
- Minimal build-your-own-bundle route

Catering routes and real order submission are excluded.

## Related documents

- [`section-browsing.md`](./section-browsing.md): single-page section model,
  sidebar/tab scrolling, scroll-spy, deep links, URL synchronization
- [`product-modal.md`](./product-modal.md): product detail modal behavior,
  backdrop blur, routing, scroll restoration, accessibility
- [`../../foundation/frontend/ui-refinements.md`](../../foundation/frontend/ui-refinements.md):
  hover/selected states, Google Material icons, radius and spacing rules

## Routes

- `/menu`: menu landing.
- `/menu/section/[sectionId]`: renders the full menu (all categories) as one
  page. `[sectionId]` is the initial scroll target, not a content filter.
  `?sectionId=<slug>` is the shareable active-section query.
- `/menu/picker/[productId]`: product detail modal route. The current section
  page remains behind the modal; `?callbackUrl=<encoded section URL>` restores
  the section and scroll position on close.
- `/menu/bundle/[bundleId]`: build-your-own-bundle shell.

## Components

- `MenuPromoRail`: client component with a horizontally scrollable promo
  rail and previous/next controls on desktop.
- `MenuCategoryGrid`: image-led category cards on desktop and full-width
  divided rows on mobile.
- `MenuItemCard`: product row card with name, description, price, art, and a
  picker link that includes the encoded section callback URL. The product name
  is an `h3`.
- `MenuLandingPresenter`: location banner, promo rail, and category grid.
- `MenuSectionPresenter`: server presenter that composes `LocationBanner` with
  `MenuSectionBrowser`.
- `MenuSectionBrowser` (client): owns all active-section state, scroll-spy,
  section navigation, initial deep-link scrolling, and `?sectionId` URL sync.
- `MenuSectionNav` (client): desktop sticky sidebar and mobile sticky horizontal
  tab bar; owns selected/active presentation and auto-centers the active mobile
  tab.
- `MenuSectionBlock`: section anchor, heading, item grid, bundle card, and empty
  state.
- `MenuPickerCard`: product media, title, description, additional information,
  price, and footer CTAs for the modal.
- `MenuPickerModal` (client): route-backed dialog shell with backdrop, blur,
  scroll lock, focus trap, Escape handling, and close/restore behavior.

The scroll-spy logic lives directly in `MenuSectionBrowser`; no separate
`useMenuSectionScrollSpy` hook was needed.

## Data and Services

Mock data lives in `src/features/menu/data/mockMenu.ts`. Categories, menu
items, and promotions include an `art` key that maps to the original
`FoodIllustration` variants.

`menuService` exposes async-compatible contracts:

- `getMenuCategories()`
- `getMenuPromotions()`
- `getMenuSections()`: all categories with their items, for the single-page
  section route
- `getMenuSection(sectionId)`
- `getMenuItem(itemId)`

## State and Interactions

- Category cards on the landing page link to `/menu/section/[sectionId]` and
  land at that section within the full menu.
- The section route renders every category. Desktop sidebar buttons and mobile
  tabs scroll to sections; the user can continue scrolling up or down into
  other sections. Smooth scrolling is skipped when `prefers-reduced-motion` is
  set.
- Scroll-spy updates the active sidebar item/tab and the `?sectionId` query
  without adding history entries. URL updates are guarded to
  `/menu/section/*` so the modal route is never polluted with `sectionId`.
- Clicking a product card opens the route-backed product modal over the current
  section. Closing (Escape, close button, or browser back) restores the section
  URL and scroll position.
- Promo rail controls scroll the rail without changing routes.
- Product picker "Add to bag" writes to the shared mock cart and shows an
  "Added to your bag" confirmation with a bag link.
- The compact product modal’s "Check Price & Availability" link routes to the
  store locator with `/menu` as the callback. This was not observed on the later
  full customization surfaces, which use quantity and `Add to Bag - ${price}`
  instead; do not assume it belongs on every picker.
- The mobile section view uses a horizontally scrollable tab bar instead of the
  desktop sidebar. The tab bar is sticky below the header, and the active tab
  is scrolled into view when the section changes. The `Full Menu` link remains
  above it.

## Responsive Behavior

The landing category grid uses one full-width row per category on mobile and
four to five cards per row on desktop. The section navigator is a sticky
desktop sidebar from `md`; mobile uses a sticky, horizontally scrollable tab row
with an active underline. Product cards remain a single column on mobile and two
columns from the `sm` breakpoint. The product modal is centered on desktop and a
full-width bottom sheet on mobile. Sections use a `120px` scroll offset
(`scroll-mt-[120px]` and `SCROLL_OFFSET = 120`) so the heading clears the sticky
header and sticky mobile tabs.

## Known Limitations

Item modifiers, combo rules, real availability, and real prices require
future business data and CMS integration. The bundle route remains a minimal
shell compared with the product picker. The local product modal keeps the
existing `Add to bag` CTA instead of the reference `Start Order` label, and its
height is content-driven rather than forced to the exact reference pixel
height. Imagery uses original illustrations rather than licensed photography.
See [`section-browsing.md`](./section-browsing.md) and
[`product-modal.md`](./product-modal.md) for implementation details and
accepted deviations.
