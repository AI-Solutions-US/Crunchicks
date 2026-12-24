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
  cards carry their own eyebrow and tone (`cream`, `paper`, or `teal`), and a
  single promotion is centered at a narrower width instead of leaving empty
  grid columns. Crowd-favorite hover lifts and art scaling are motion-safe.
- `PrivacyNotice`: client-side dismissible privacy dialog with "Cookies
  Settings" (links to the privacy policy), "Accept All", and close controls.
  Cookie settings are not available yet, so no choice is saved; "Accept All"
  and close only dismiss the notice. While visible, it reserves bottom scroll
  padding and scrolls focused content clear of the notice on mobile.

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
frontend-owned static content from `src/features/home/data/staticHome.ts`
instead of throwing: two slides ("Order Ahead" → store locator, "Explore the
Menu" → `/menu`) and the community promotion. This content has no product
names, prices, badges, or product links, because menus and prices are
restaurant-specific. Crowd favorites use mock menu-section paths tied to mock
content, so they are omitted and the section is hidden. `HomePromotion.eyebrow`
and `HomePromotion.tone` are authored on each record; the static community
promotion uses the teal tone and centers when it is the only card. Mock mode is
unchanged.

## State and Interactions

Only carousel state and privacy notice visibility are client state. Pickup,
delivery, offer, menu, and promotion entries navigate to local routes.
No purchase or external transaction is performed.

## Reference parity status

The homepage uses original responsive food illustrations, peeking carousel
slides, stronger campaign composition, image-led crowd-favorite/promotion
cards, and improved desktop/mobile spacing. `HOME-03` remains open because the
privacy notice still uses simulated consent copy and controls rather than a
production consent integration; "Cookies Settings" links to the privacy policy
and states that cookie settings are not available yet.

## Assets

The homepage uses original vector food illustrations instead of copied Crunchicks
brand photography or artwork. A licensed asset manifest can replace these
illustrations later without changing the card contracts.

