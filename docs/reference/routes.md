# Routes

## Observed routes

| Route | Page | Status | Notes |
|---|---|---|---|
| `/` | Homepage | Accessible | Shared header; desktop navigation and mobile bottom tab navigation |
| `/menu` | Menu landing | Accessible | Location prompt, promotional banner, category cards |
| `/menu/section/{id}` | Full menu at a section | Accessible and inspected | Renders every category on one page; `{id}` is the initial scroll target. `?sectionId={id}` is the shareable active-section query |
| `/menu/picker/{id}` | Product customization modal | Accessible and inspected | Route-backed `role="dialog"` with required modifier groups, quantity, add-ons, and validation. Accepts `?callbackUrl=` to restore the section/scroll and `?isEdit=true&isFromCart=true` from bag edit; needs a selected store. Full details in [`../features/order-customization/frontend/README.md`](../features/order-customization/frontend/README.md) |
| `/menu/picker-{id}` | Direct product link | Link observed | Promo cards link to this alternate picker format; exact rendering not inspected |
| `/menu/bundle/{id}` | Bundle builder | Link observed | Route format discovered from menu category links; the menu’s “Build Your Own Bundle” sidebar item scrolls in-page rather than navigating |
| `/offers` | Offers | Accessible | Location-dependent promotional cards and promo-code entry |
| `/offers/apply` | Apply offers | Link observed | Action destination; interaction not completed |
| `/offers/{id}` | Individual offer | Link observed | Home carousel links to offer detail |
| `/bag` | Shopping bag / pre-checkout | Accessible and inspected | Pickup details with mini map, pickup time, editable customized line items, recommendations, optional signup, payment methods; details in [`../features/bag/frontend/README.md`](../features/bag/frontend/README.md) |
| `/cart` | Local cart route | Local implementation | The local app currently uses `/cart`; reference-aligned target is `/bag` |
| `/store-locator` | Restaurant finder with map | Accessible and inspected | Dialog with pickup/delivery switch, geocoder search, MapKit-style canvas, nearby result cards, and `Pick Up Here` selection; details in [`../features/store-locator/frontend/README.md`](../features/store-locator/frontend/README.md) |
| `/restaurants` | All locations | Footer link observed | Not separately inspected |
| `/explore-menu` | Footer menu destination | Footer link observed | Not separately inspected |
| `/rewards` | Rewards | Accessible and inspected | Embedded rewards/loyalty content with sign-up, points earning, redemption, and FAQ sections. The page iframe points to `https://campaign.popeyes.com/rewards`. |
| `/signup` | Sign Up / Log In | Accessible | Email, Apple, and Google authentication options |
| `/signup/otp` | One-time-code verification | Verified | Email login code entry route |
| `/frequently-asked-questions` | FAQs | Footer link observed | Not separately inspected |
| `/support` | Support | Footer link observed | Not separately inspected |
| `/company` | Company | Footer link observed | Not separately inspected |
| `/our-story` | Our Story | Footer link observed | Not separately inspected |
| `/gift-cards` | Gift Cards | Footer link observed | Not separately inspected |
| `/foundation` | Foundation | Footer link observed | Not separately inspected |
| `/franchise` | Open a Crunchicks | Footer link observed | Not separately inspected |
| `/nutritional-information` | Nutrition and allergens | Footer link observed | Not separately inspected |
| `/terms-of-service` | Terms | Footer link observed | Not separately inspected |
| `/privacy-policy` | Privacy | Footer link observed | Not separately inspected |
| `/accessibility-statement` | Accessibility | Footer link observed | Not separately inspected |
| `/delivery-terms` | Delivery terms | Footer link observed | Not separately inspected |
| `/catering` | Catering | Link observed; excluded from storefront audit | Link exists but catering implementation is not included in this audit |

## Crunchicks site routes and ordering

These are separate from the Popeyes reference routes above.

| Route | Page | Status | Notes |
|---|---|---|---|
| `https://crunchicks.com/` | Marketing homepage | Accessible in user's open Chrome | About, Featured, Reviews, and Order Online links; Playwright CLI was separately blocked by HTTP 403 |
| `https://crunchicks.com/#about` | About section | Observed in user's open Chrome | About copy mentions bone-in chicken, wings, tenders, loaded wraps, seafood, lemonades, funnel cake fries, and loaded fries |
| `https://crunchicks.com/#menu` | Featured/menu anchor | Link observed | The homepage's menu actions link to the external Order Online provider; no itemized catalog was exposed on the page |
| `https://order.online/business/14650281` | Crunchicks ordering entry | Catalog and sample customizers inspected in user's Chrome after verification | Redirected to `https://order.online/business/14650281/store/35427845?pickup=true&redirected=true`; 355 Child St, Rochester, NY, pickup selected. DoorDash Commerce Platform footer. Cloudflare challenge separately blocked Playwright CLI and reappeared during a later item request. Catalog evidence is partial and store-scoped; see [`../features/menu/frontend/catalog-research.md`](../features/menu/frontend/catalog-research.md). |

## Audit note

The route list describes navigation coverage, not visual parity. The current
local storefront has most route shells, but image-led content, complete footer
destinations, and reference-level page composition remain inconsistent. See
[`inconsistencies.md`](./inconsistencies.md) for the implementation matrix.

## Menu route behavior

- `/menu/section/sandwiches` renders all `14` categories as one continuous
  page (about `9276px` tall at `1920x900`).
- Sidebar clicks scroll to the matching section and update `?sectionId=<uuid>`
  with replace semantics (no new history entry).
- Scrolling updates the active sidebar item and the query string.
- Loading a URL with `?sectionId=<uuid>` scrolls to that section after
  hydration. Loading `/menu/section/sandwiches` without the query starts at the
  top.
- Category cards on `/menu` link to `/menu/section/{id}` and should land at the
  matching section within the full menu.
- `Build Your Own Bundle` scrolls to an in-page bundle section; it is not a
  route change in the reference.

## Product modal routing

- Product cards link to `/menu/picker/{id}?callbackUrl=<encoded section URL>`.
- Opening pushes one history entry, keeps the menu mounted, locks body scroll,
  and renders a `role="dialog"` with a grey scrim and background blur.
- Escape and the close button dismiss the modal and return to `callbackUrl`
  without adding history. Backdrop clicks do not dismiss.
- Direct `/menu/picker/{id}` without `callbackUrl` renders the modal over the
  homepage as the default background.
- Browser Back from the modal returns to the previous section/scroll position.

## Product customization routing

- The full customization surface uses the same `/menu/picker/{id}` route but is
  unavailable until a store is selected. Before selection the user-provided URL
  rendered `Uh oh! Sorry… Your selection is not available or could not be
  found.`; after selecting `358 7th Ave, New York, NY 10001` it rendered the
  complete customizer.
- On the 2026-12-10 Chrome recheck, a direct Classic Wrap picker visit without
  a selected store showed a compact information modal. `Start Order` navigated
  to `/store-locator?callbackUrl=<encoded picker route>`. Location search
  returned no nearby locations, so this session did not reach a full
  customizer. The Crunchicks site itself returned a Cloudflare verification
  page; see
  [`../features/menu/frontend/catalog-research.md`](../features/menu/frontend/catalog-research.md).
- Successful add navigated to the decoded `callbackUrl`, preserving `id` and
  `sectionId` query params.
- Bag `Edit` opens `/menu/picker/{id}?isEdit=true&isFromCart=true`; the CTA reads
  `Update - ${total}`.
- Option groups and exact observed copy are in
  [`../features/order-customization/frontend/option-groups.md`](../features/order-customization/frontend/option-groups.md).

## Redirects and inaccessible routes

- No redirects were observed for the inspected menu, offers, rewards, or
  picker routes.
- `/menu/section/{id}` is not a filtered category page; it is the full menu
  scrolled to `{id}`.
- The live `/rewards` page stayed in a loading skeleton during the final
  inspection; the page content itself was verified earlier and via the saved
  reference screenshot.

## Shared navigation destinations

- Menu
- Restaurants
- Offers
- Rewards
- Shopping bag
- Sign Up
- Home, Offers, Menu, Rewards, and Bag mobile bottom tabs

## Evidence label

- **Observed:** loaded or activated in the browser.
- **Link discovered:** present in page markup or navigation but not fully inspected.
