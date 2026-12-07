# Homepage Frontend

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
and `actionLabel` fields. `homeService.ts` provides an async-compatible read
contract for future API replacement.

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

