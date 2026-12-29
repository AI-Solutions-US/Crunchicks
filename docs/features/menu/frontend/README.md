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

- [`../backend/README.md`](../backend/README.md): menu/catalog API ownership
  and unresolved integration rules
- [`../backend/database/catalog-domain-model.md`](../backend/database/catalog-domain-model.md):
  future catalog/modifier persistence recommendation; not an approved schema
- [`section-browsing.md`](./section-browsing.md): single-page section model,
  sidebar/tab scrolling, scroll-spy, deep links, URL synchronization
- [`catalog-research.md`](./catalog-research.md): current live-reference
  findings, product customization patterns, catalog-source limitations, and
  links to screenshots
- [`../backend/database/catalog-domain-model.md`](../backend/database/catalog-domain-model.md):
  future catalog/modifier persistence recommendation; not an approved schema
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

### API mode (Phase 1, implemented)

With `NEXT_PUBLIC_DATA_SOURCE=api`, menu services take a `restaurantId` and
call the store-scoped endpoints through `apiRequest`; wire types are in
`types/menuApi.types.ts` and mappers in `services/menuApiMappers.ts`.

- `getRestaurantMenu(id)` → `GET /api/v1/restaurants/{id}/menu`.
  `getMenuCategories`, `getMenuSections`, and `getMenuSection` derive from it.
- `getMenuItem(itemId, id)` → product detail endpoint;
  `menu_product_not_found` → `null`.
- `getMenuPromotions()` returns `[]` (no promotions contract); the promo rail
  is hidden when empty.
- Category mapping: `href` = `/menu/section/{categoryId}`. Landing categories
  are the categories that have a section, so every card resolves.
- Product mapping: `price` is a display-only number parsed from the decimal
  `fromPrice` string (`priceIsFrom` adds a "From" label when
  `variantCount > 1`). A product that is unavailable, not `active`, or has no
  `fromPrice` is mapped with `available: false`; its card shows "Sold
  out" instead of a price and its picker cannot add to bag.
- Photos: `mediaRefs` of a product or category become `photo`, shown by
  `DishPicture` in the menu grid, side navigation, product cards, option cards,
  and bag. A category without its own photo shows its first product. A photo
  that is missing or cannot be loaded is replaced by the illustration. Approved
  ingredient photos are shown on choices; see the
  [Food Studio](../../cms/backend/food-studio.md).
- Exploded view: only in the product window, and only when the customer presses
  "See what's inside". It then stays open and follows the choices. Photos and
  drawings are never mixed: a dish is shown in photos once everything that is
  always in it has an approved one, and is drawn until then. A product with a
  photo has the button only when its dish can be shown in photos (`canOpen`).
  When staff arranged the dish in the CMS (`arrangement`), their layers replace
  the built-in drawing.
- Without an uploaded photo, a dish shows its picture from the owner's menu boards
  (`dishPhotos.ts`), or a drawing when the boards do not show it. In the product
  window that picture stays until the first choice; then the picture follows the
  order.
- A choice that nothing shows ("Extra crispy"), or that leaves something out ("No
  ranch"), appears as a name without a picture (`plain`).
- Illustrations: `dishFor()` in `src/features/food-art`
  picks a rendered dish by product or option name, and falls back to tenders.
  A dish is a set of transparent parts from `public/food` with a place in the
  finished dish and one in the exploded view. Cards show the finished dish. In
  the product window the picture follows the order: `composeDish.ts` builds it
  from the chosen size, options, and description, and `LiveDish.tsx` moves the
  parts. A chosen part drops in, a removed one lifts off, and a required choice
  still to be made is faded. New options need no code when their names match a
  rule in `dishFor.ts`; others are left out of the picture. The pictures are
  original renders ([`tools/food-art`](../../../../tools/food-art/README.md))
  and the product window says they are illustrations. Never substitute Popeyes assets.

**Store context.** Menu server components call
`loadForSelectedRestaurant()` (`services/storeContext.ts`). In mock mode it
never reads cookies, so mock routes stay statically prerendered. In API mode
it reads the `crunchicks_restaurant_id` cookie; with no selection, or when the
API returns `restaurant_not_found`, the route renders `ChooseRestaurantState`
("Choose a restaurant to see its menu", linking to `/store-locator` with a
callback). No default store is ever chosen. A restaurant without a published
release (`releaseId: null`, empty sections) renders `EmptyMenuState`. Any
other `ApiError` (e.g. `service_unavailable`, `network_error`) propagates to
`app/error.tsx`.

**Rendering.** `menu/section/[sectionId]`, `menu/picker/[productId]`, and the
`@modal` intercept have no `generateStaticParams`: IDs belong to a restaurant
and are unknown at build time, so these routes render on request and the build
performs no API requests. `app/menu/page.tsx` wraps `MenuContainer` in
`Suspense` so the page shell shows while the menu loads.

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

API mode: menu reads are store-scoped and live. Products and categories show their
uploaded photo, or a drawing when there is none. Nutrition/calories are not served,
menu promotions are empty, fulfillment-mode-specific availability (`fulfillmentModes`) is not yet
used to filter, and the `bundles` special-case card only applies to mock data.
The seeded catalog is demo input, not an approved production menu; the Crunchicks
menu is in [`backend/catalog/`](../../../../backend/catalog/README.md) and is
managed in the CMS.

The live
Crunchicks site could not be inspected because it returned a Cloudflare
verification page; current local menu/mock-customization records are not
evidence of the client's actual menu. See
[`catalog-research.md`](./catalog-research.md) before extending the catalog.
The bundle route remains a minimal shell compared with the product picker. The
local product modal keeps the existing `Add to bag` CTA instead of the
reference `Start Order` label, and its height is content-driven rather than
forced to the exact reference pixel height. Imagery uses original
illustrations rather than licensed photography.
See [`section-browsing.md`](./section-browsing.md) and
[`product-modal.md`](./product-modal.md) for implementation details and
accepted deviations.
