# Homepage Frontend

The current homepage reads mock content. Its target published-content and
promotion data boundary is documented in
[`../backend/README.md`](../backend/README.md).

## Scope

The homepage implementation is based on observed reference structure:

- Promotional carousel
- Pickup and delivery entry points
- Crowd-favorite product cards
- Promotional story cards
- Privacy notice

Catering content is intentionally excluded.

## Components

- `HomeContainer`: loads typed mock homepage content.
- `HomePresenter`: composes the location banner, hero carousel, crowd
  favorites, and promotional cards.
- `HomeCarousel`: client-side carousel with peeking side slides, previous and
  next controls, dots, pause control, and theme-aware copy.
- `PrivacyNotice`: client-side dismissible privacy dialog with "Cookies
  Settings", "Accept All", and close controls.

## Hooks

- `useCarousel`: active slide, pause state, previous, next, and direct selection.

## Mock Data

Homepage slides, crowd favorites, and promotional cards are kept in
`src/features/home/data/mockHome.ts`. Slides include `theme`, `badge`, `legal`,
and `actionLabel` fields. `homeService.ts` is currently a mock service and should
be replaced by the typed published-content service for production.

## API mode (Phase 1)

The backend has no homepage-content contract. With
`NEXT_PUBLIC_DATA_SOURCE=api`, `getHomeContent()` returns explicitly
frontend-owned static content from `src/features/home/data/staticHome.ts`
instead of throwing: two slides ("Order Ahead" → store locator, "Explore the
Menu" → `/menu`) and the community promotion. This content has no product
names, prices, badges, or product links, because menus and prices are
restaurant-specific. Crowd favorites reference mock product IDs, so they are
omitted and the section is hidden. `HomePromotion.eyebrow` optionally overrides
the position-based card label. Mock mode is unchanged.

## State and Interactions

Only carousel state and privacy notice visibility are client state. Pickup,
delivery, offer, menu, and promotion entries navigate to local routes.
No purchase or external transaction is performed.

## Reference parity status

The homepage uses original responsive food illustrations, peeking carousel
slides, stronger campaign composition, image-led crowd-favorite/promotion
cards, and improved desktop/mobile spacing. `HOME-03` remains open because the
privacy notice still uses simulated consent copy and controls rather than a
production consent integration.

## Assets

The homepage uses original vector food illustrations instead of copied Crunchicks
brand photography or artwork. A licensed asset manifest can replace these
illustrations later without changing the card contracts.

