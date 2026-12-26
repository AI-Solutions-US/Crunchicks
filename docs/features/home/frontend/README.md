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
  next controls, dots, pause control, and theme-aware copy. Each slide and its
  previews honour the slide's `orange` or `cream` theme, including badge, eyebrow,
  copy, legal, and action colors. Slide titles are `h2` under a stable hidden
  page `h1`; the side previews are pointer shortcuts only and stay out of the
  tab order. Dots keep 24x24 tap targets with 3:1 or better contrast on Flour
  surfaces, and the pause control uses a 16px play/pause icon in a 40px button.
  Autoplay starts paused when `prefers-reduced-motion: reduce` is active and
  pauses while the carousel is hovered or holds keyboard focus; the pause
  button still toggles autoplay.
- `HomePresenter`: Order Pickup is the primary Action Orange pill; Order
  Delivery is the white outlined secondary pill in the adjacent slot. Promotion
  cards carry their own eyebrow and tone (`cream`, `paper`, or `soft`), and a
  single promotion is centered at a narrower width instead of leaving empty
  grid columns. Dish cards always show the finished dish. One carousel slide
  (`exploded: true`), a sandwich, is shown taken apart.
  Order Delivery opens the restaurant finder in pickup mode, because the finder
  offers only pickup until delivery works.
- `PrivacyNotice`: client-side dismissible notice with a short cookie text, an
  "OK" button and a close control. Both only dismiss it; no choice is saved.
  While visible, it reserves bottom scroll padding and scrolls focused content
  clear of the notice on mobile.

## Hooks

- `useCarousel`: active slide, pause state, previous, next, and direct selection.
  Derives the initial pause state from `prefers-reduced-motion` and accepts a
  `hold` flag that temporarily stops autoplay while the carousel is hovered or
  focused.

## Mock Data

Homepage slides, crowd favorites, and promotional cards are kept in
`src/features/home/data/mockHome.ts`. Mock product names come from the client
menu evidence in
`docs/features/menu/backend/database/client-menu-evidence.md`. Mock slides
carry no prices, dates, delivery terms, badges, or legal lines, and omit an
eyebrow where it would only repeat the wordmark; their links target existing
menu sections. `homeService.ts` is currently a mock service and should be
replaced by the typed published-content service for production.

## API mode (Phase 1)

The backend has no homepage-content contract. With
`NEXT_PUBLIC_DATA_SOURCE=api`, `getHomeContent()` returns explicitly
frontend-owned static content from `src/features/home/data/staticHome.ts`: two
slides ("Order Ahead" → store locator, "Explore the Menu" → `/menu`) and the
kinds of food under "On the menu". It has no prices or product links, because
menus and prices are restaurant-specific. There are no static promotions, so
that section is hidden.

## State and Interactions

Only carousel state and privacy notice visibility are client state. Pickup,
delivery, offer, menu, and promotion entries navigate to local routes.
No purchase or external transaction is performed.

## Reference parity status

The homepage uses original responsive food illustrations, peeking carousel
slides, stronger campaign composition, image-led crowd-favorite/promotion
cards, and improved desktop/mobile spacing. `HOME-03` remains open because the
privacy notice does not save that it was dismissed and is not a production
consent integration.

## Assets

The homepage uses original rendered food pictures instead of copied Crunchicks
brand photography or artwork. A licensed asset manifest can replace these
illustrations later without changing the card contracts.

