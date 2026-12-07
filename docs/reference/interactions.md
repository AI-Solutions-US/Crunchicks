# Interactions

| Starting page | Element | Action | Observed result | Confidence |
|---|---|---|---|---|
| Homepage | Privacy banner | Accept All | Banner entered a closed/consent state and homepage remained accessible | Observed |
| Homepage | Previous/Next slide | Click | Carousel advanced or reversed; slide indicator changed | Observed |
| Homepage | Carousel pagination | Click | Carousel changed to the corresponding slide | Observed |
| Homepage | Pause slideshow | Click | Slideshow control became available | Observed |
| Homepage/Menu | Header Menu link | Click | Navigated to `/menu` | Observed |
| Homepage/Header | Restaurants link | Click | Opened `/store-locator` | Observed |
| Homepage | Order Pickup | Click | No verified purchase flow; location/ordering UI was invoked or presented | Inferred/partially unknown |
| Homepage | Order Delivery | Click | No verified purchase flow; location/ordering UI was invoked or presented | Inferred/partially unknown |
| Menu | Choose a Location | Click | Opened `Find a Location` dialog | Observed |
| Location dialog | Search box | Enter location | Search UI remains in dialog; result completion was not verified | Unknown |
| Location dialog | Near me | Click | Started loading nearby locations; map/location requests were subject to environment/network limitations | Observed/limited |
| Location dialog | Delivery switch | Click | UI offers switching fulfillment mode; no address was submitted | Observed |
| Menu | Category card | Click | Navigated to menu section, picker, or bundle route | Observed |
| Sandwich category | Full menu/category links | Navigate | Page exposed grouped sections and product links across the full menu | Observed |
| `/menu/section/sandwiches` | Desktop category sidebar item | Click | Scrolled to the matching section on the same page; URL gained `?sectionId=<uuid>`; no new history entry | Observed |
| `/menu/section/sandwiches` | Page scroll | Scroll through sections | Active sidebar item followed the scroll position; URL `?sectionId` updated; no new history entry | Observed |
| `/menu/section/sandwiches` | Deep link with `?sectionId=<uuid>` | Load URL | Page loaded and scrolled to the matching section after hydration | Observed |
| `/menu/section/sandwiches` | `Build Your Own Bundle` sidebar item | Click | Scrolled to the bundle section on the same page; did not navigate to the bundle route | Observed |
| `/menu/section/sandwiches` | Menu product card | Click | Navigated to `/menu/picker/<id>?callbackUrl=...`; the menu page stayed mounted behind a `role="dialog"` modal; body scroll locked; history gained one entry | Observed |
| Product modal | Backdrop area | Click | Modal remained open; backdrop click does not dismiss in the reference | Observed |
| Product modal | Close button or Escape | Click / keypress | Modal closed; URL returned to the `callbackUrl`; previous section scroll position restored | Observed |
| `/menu/picker/<id>` | Direct URL without `callbackUrl` | Load URL | Modal rendered over the homepage as the default background | Observed |
| `/offers` | Offer card | Inspect | Tags such as `WELCOME DEAL` overlay the top-left of the artwork; card uses image-first composition | Observed |
| `/rewards` | Hero banner | Inspect | Tall full-bleed orange campaign hero filling the viewport below the sub-navigation (about `794px` visible at `1920x900`) | Observed |
| Offers | Offer card | Click | Navigated toward `/store-locator?callbackUrl=%2Foffers` | Observed |
| Homepage | Promotional Learn More/Try It Now | Click | Promotional destination behavior was not fully verified | Unknown |
| Any page | Mobile bottom tab | Click | Navigated to Home, Offers, Menu, Rewards, or Bag | Observed |
| `/rewards` | Rewards Sign Up link | Click | Opened the `/signup` Sign Up / Log In modal | Observed |
| `/signup` | Email Address field | Submit valid email | Redirected to `/signup/otp` and sent a six-digit login code | Observed |
| `/signup/otp` | Validation code | Enter submitted verification code | User signed in, alert confirmed, and homepage showed `0 Points` | Observed |
| Authenticated homepage | 0 Points control | Inspection | Account state changed from Sign Up to an authenticated points control | Observed |
| Rewards campaign iframe | Hero | Load/reload | Heading, support line, CTA block, and decorative coins faded/slid from initial inline offsets to final visible positions over about `1s` | Observed |
| Rewards `#freebies` desktop | Freebie cards | Scroll through section | Cards stayed at identity transform/opacity `1`; no reveal animation was observed | Observed |
| Rewards `#freebies` mobile | Webflow carousel next/previous dots | Click | Slide track changed to `matrix(1, 0, 0, 1, -390, 0)`; slide 2 became visible and slide indicators changed | Observed |
| Rewards `#rewards` | Sticky points cards | Scroll | Cards moved into staggered sticky positions; earlier cards became progressively smaller/dimmer while the newest card was full size/brightness | Observed |
| Rewards FAQ | `General`, `Earning`, `Point Balances`, `Redemptions` tabs | Click | `aria-selected` and visible panel content changed | Observed |
| Rewards FAQ | `How soon will my points show up?` accordion | Click at desktop | Paragraph height stayed `32px`; no clear height animation was observed for this item | Observed/limited |
| `Classic Wrap` picker | `Regular Combo` / `Large Combo` meal cards | Click | Title changed to `Classic Wrap Combo` / `Classic Wrap Large Combo`; price, calories, and visible side/drink groups changed | Observed |
| `Classic Bacon & Cheese Chicken Sandwich Combo` picker | `Choose Your Sandwich Preparation` | Inspect | Options `Classic`, `Spicy`, `Honey BBQ` were visible; selection outcome was not tested | Observed |
| Full product customizers | `Check Price and Availability` | Search/inspect | No availability CTA was found; only informational `Additional Information` copy mentions availability | Observed absence |
| Reference `/bag` | Payment methods | Inspect | `Order with`, PayPal, Credit Card, and Gift Card controls were disabled while totals were unavailable | Observed |

## Audit parity gaps

- The local carousel controls and local cart add flow are functional, but the
  reference-level visual states for carousel slides, location selection, and
  checkout are not reproduced. Offer card and rewards hero refinements are
  implemented; remaining gaps are tracked in `inconsistencies.md`.
- The local location selector uses mock data and does not claim real
  geolocation or restaurant inventory.
- The menu section renders all categories on one route with scroll-spy and
  `?sectionId`, and the product picker opens as a route-backed modal with a
  standalone fallback. Implementation details are in
  [`../features/menu/frontend/section-browsing.md`](../features/menu/frontend/section-browsing.md)
  and [`../features/menu/frontend/product-modal.md`](../features/menu/frontend/product-modal.md).
- Offer card badge stacking and rewards hero height refinements are implemented
  as documented in [`../features/offers/frontend/visual-refinements.md`](../features/offers/frontend/visual-refinements.md)
  and [`../features/rewards/frontend/hero-banner.md`](../features/rewards/frontend/hero-banner.md).
- The full parity backlog is tracked in
  [`inconsistencies.md`](./inconsistencies.md), especially `HOME-03`,
  `LOC-01`, and `CART-01`.

## Product customization and checkout observations

- Product customization is required before add: meal size, honey radio, side,
  drink, and recommended add-ons are presented as a scrollable dialog with a
  sticky quantity/CTA footer.
- Incomplete required groups block add with `Wait! You're missing items` /
  `Please complete your selections before adding to bag.` / `Okay`.
- Quantity increment from `1` to `4` changed the CTA from `$11.19` to `$44.76`.
- Successful add navigated to the encoded callback section and showed a toast:
  `Honey Chicken Biscuit with Bacon and Cheese Combo added to bag.`
- Bag `Edit` opens the same picker in `isEdit=true&isFromCart=true` mode.
- Bag totals were in an error state (`Unable to retrieve taxes and totals…`) and
  payment buttons were disabled; no checkout submission was performed.
- Locator search for `10001` produced geocoder suggestions; selecting
  `10001 New York, NY, USA` populated nearby restaurants. Selecting
  `Pick Up Here` on `358 7th Ave` navigated to `/menu` with a selected-store
  banner.
- Full details:
  [`../features/order-customization/frontend/README.md`](../features/order-customization/frontend/README.md),
  [`../features/bag/frontend/README.md`](../features/bag/frontend/README.md),
  [`../features/store-locator/frontend/README.md`](../features/store-locator/frontend/README.md).

## Blocked / not performed

- Authenticated bag and post-login checkout states were not verified. A sign-in
  attempt from `/bag` with a user-provided email failed twice with
  `An error occurred while logging in.` The browser console showed repeated
  `403` responses from `https://www.popeyes.com/graphql`, and no OTP entry
  screen appeared. Loading `/signup/otp` directly redirected to `/signup` with
  the standard email form.
- Real pickup or delivery checkout
- Payment or purchase submission
- Personal or location details submission
- Catering flows
- Map pin click/zoom interactions
- Near-me geolocation request
