# Bag Frontend

## Status

Implemented. The local `/bag` route renders the documented pre-checkout shell
with pickup details, customized line items, recommended add-ons, optional
signup, disabled payment choices, and a totals error state. `/cart` now redirects
to `/bag`. The sections below remain the observed reference contract.

With API data, `/bag` is `src/features/orders/components/BagCheckout.tsx`: real
totals, pickup times, and order placement; see
[`../../checkout/backend/orders.md`](../../checkout/backend/orders.md).

The rest describes the mock demo. Target cart persistence,
checkout, order placement, payment, and account integration are documented in
[`../../cart/backend/README.md`](../../cart/backend/README.md),
[`../../checkout/backend/README.md`](../../checkout/backend/README.md), and
[`../../login-signup/backend/README.md`](../../login-signup/backend/README.md).

## Evidence

- Route: `https://www.popeyes.com/bag`
- Chrome/Playwright session: `popeyes`, desktop `1440x900`, mobile `390x844`.
- State used: one customized `Honey Chicken Biscuit with Bacon and Cheese Combo`
  line item, quantity `4`, total `$44.76`.
- Screenshots:
  - `screenshots/reference/popeyes-bag-desktop-1440x900.png`
  - `screenshots/reference/popeyes-bag-desktop-bottom-1440x900.png`
  - `screenshots/reference/popeyes-bag-mobile-390x844.png`

## Route and shared layout

- `/bag` is reached from the header `Bag` control and from successful
  customization `Add to Bag`.
- The reference bag is a focused checkout shell, not the standard homepage
  content. It has a top-left close/cancel `X` (`46x48` at `x=0 y=8`) and a
  `Pick Up Order` title.
- The shared header/bottom navigation is replaced or hidden inside this flow;
  the observed page starts with the bag shell rather than the normal homepage
  carousel.

## Desktop layout `1440x900`

- Content column: `x=176`, width `1088`.
- Page scroll height: `1766px`.
- Top sign-in strip: `Already have an account? Earn points towards your next
  meal.` plus `Sign In` button `82x40` at `x=1166 y=106`.
- Section headings:
  - `Pick Up Details` at `y=190`.
  - `Pick Up Time` at `y=692`.
  - `Your Bag` at `y=830`.
  - `Optional Signup` at `y=1154`.
  - `Select Payment Method` at `y=1506`.

## Components

- `BagHeader`: cancel button and fulfillment label (`Pick Up Order`).
- `SignInBanner`: rewards prompt and `Sign In` button.
- `PickupDetails`: location warning, mini map, restaurant summary, change
  restaurant, health rating link, and pickup time controls.
- `MiniMap`: MapKit canvas `1088x200` with restaurant pins; a compact version of
  the locator map.
- `BagItemRow`: thumbnail `48x31`, title, customization lines, line price,
  `Edit`, and quantity stepper.
- `TotalsError`: `Something Went Wrong` / `Unable to retrieve taxes and totals
  from this restaurant at this time.`
- `UtensilsAndCondiments`: `Include Utensils?`, `Straws, Napkin, Fork`, `Add
  Condiments`, `Return to Menu`.
- `RecommendedForYou`: horizontal add-on rail with plus buttons.
- `OptionalSignup`: four benefit lines and email input `1056x42`.
- `PaymentMethods`: `Order with`, `PayPal`, `Credit Card`, `Gift Card`; all were
  disabled in the observed state because totals were unavailable.

## Line item structure

Observed customization summary under the item title:

```text
Honey Chicken Biscuit With Bacon And Cheese
No Honey
Regular Cajun Fries
Regular Coca-cola
$44.76
Edit
[−] 4 [+]
```

- `Edit` button `28x20` with aria-label
  `Edit Classic Chicken Sandwich Combo (Updated)`.
- Quantity controls are `34x34`.
- `Edit` opens
  `/menu/picker/{productId}?isEdit=true&isFromCart=true` and changes the
  customizer CTA to `Update - $44.76`.

## Interactions observed

- `Change Restaurant` (`137x34`) is a link-style button that returns to the
  location flow.
- `Pick Up Time` includes a `Later` button (`169x34`) and time chips such as
  `07:15 AM EST`, `07:30 AM EST`, `07:45 AM EST`, `08:00 AM EST`, `08:15 AM
  EST`.
- Quantity plus/minus changes the line total and CTA state.
- `Edit` opens the customization modal in edit mode.
- `Add Condiments` (`145x38`) and `Return to Menu` (`139x38`) are secondary
  actions.
- Payment buttons were disabled in the observed state. Do not infer successful
  checkout behavior.
- Sign-in was not completed.

## Responsive behavior

At `390x844`:

- Page scroll height: `1984px`.
- Content width: `358px` with `16px` side gutters.
- Headings remain stacked: `Pick Up Details`, `Pick Up Time`, `Your Bag`,
  `Recommended for You`, `Optional Signup`, `Select Payment Method`.
- Item title wraps to `214x40`.
- Quantity controls remain `34x34`; `Edit` remains `26x18`.
- Recommended rail and payment buttons stack vertically.

## Current UI shape and backend mapping

```ts
type BagLine = {
  id: string;
  productId: string;
  name: string;
  imageSrc: string;
  customizationLines: string[];
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

type BagState = {
  fulfillment: "pickup" | "delivery";
  store?: StoreSummary;
  pickupTime?: string;
  lines: BagLine[];
  totalsStatus: "ready" | "error";
  email?: string;
};
```

The current implementation uses mock services. Production integration must
follow the linked cart, checkout/payment, and authentication contracts; do not
treat the mock state as a real order or payment.

## Known limitations and uncertainties

- The exact empty-bag state was not inspected.
- Delivery mode on `/bag` was not inspected.
- Authenticated bag and post-login checkout states were not inspected. A
  sign-in attempt from the bag sign-in banner failed twice with
  `An error occurred while logging in.` and `403` GraphQL responses; no OTP
  screen appeared, and direct `/signup/otp` redirected to `/signup`.
- Totals were unavailable in the observed store/time context, so subtotal, tax,
  and total layout were not verified.
- The mini map uses MapKit canvas pins; individual pin interaction was not
  verified.
- The reference uses licensed campaign photography and brand fonts. The local
  implementation should use original assets behind the same component slots.

## Implementation

- Route: `frontend/app/bag/page.tsx` renders `BagContainer`;
  `frontend/app/cart/page.tsx` redirects to `/bag`.
- Shell: `AppShell` uses a Suspense-wrapped path-aware client boundary so `/bag`
  hides Header, Footer, and MobileNavigation while other routes keep them.
- Components:
  - `BagContainer` coordinates bag state, navigation, signup modal, and toasts.
  - `BagPresenter` renders all documented sections in order and keeps all
    payment controls disabled.
  - `TotalsError`, `AddOnCard`, `QuantityStepper`, and `MapSurface` are reused
    presentational pieces.
- Hook: `useBag` reads shared cart lines and selected store, and owns local
  pickup time, utensils checkbox, email, and recommended add-on quantities.
- Data: `mockBag.ts` holds the observed pickup context/time chips, bag add-ons,
  and signup benefits. No tax/total service is implemented; the documented
  totals error is rendered instead.
- Interactions: quantity changes update cart state; `Edit` opens the customizer
  in edit mode with `cartLineId` and `/bag` callback; `Change Restaurant` opens
  `/store-locator?callbackUrl=/bag`; `Sign In` opens the existing simulated
  signup modal.
- State is in-memory only. A full page reload resets cart and selected-store
  context to the initial mock data.
- Verified with Playwright at `1440x900` and `390x844`: focused shell, all
  sections, customized line item with detail lines, selected store details,
  disabled payment buttons, totals error, and edit round trip.

## Reference-vs-local differences — latest audit

Fresh `1440x900` inspection of `https://www.popeyes.com/bag` with one customized
combo line item confirmed the overall section order but also showed that some
content and measurements are state-dependent:

- Reference header is `64px` tall; `Pick Up Order` is a centered `115x22` H5 at
  `x=663 y=21`. The close control occupies the far left (`46x48` in the earlier
  capture).
- On the fresh capture, `Pick Up Details` was at `y=190`, `Pick Up Time` at
  `y=692`, `Your Bag` at `y=916`, `Something Went Wrong` at `y=1140`,
  `Recommended for You` at `y=1357`, and `Select Payment Method` at `y=1685`;
  page height was `1977px`. Earlier captures recorded different vertical
  positions (`Your Bag` at `y=830`, `Optional Signup` at `y=1154`, payment at
  `y=1506`, page height `1766px`). Treat exact positions as dynamic.
- An `Optional Signup` heading was present in earlier captures but was not
  exposed as a heading in the fresh capture; the numbered benefits were still
  present. The local implementation always renders the heading.
- Reference signup benefits in the fresh capture were numbered
  `1. Get a treat with your next order.`, `2. Earn more of your favs free.`,
  `3. Check out faster.`, `4. Order Ahead.` Local `mockBag.ts` uses different
  benefit copy and `BagPresenter` renders green check icons in a two-column
  grid rather than numbered lines.
- Reference payment controls were all disabled in the totals-error state. The
  `Order with` label was itself a disabled full-width control, PayPal was an
  icon-only disabled button with `aria-label="PayPal"`, and Credit Card/Gift Card
  were disabled buttons. The local implementation renders `Order with` as a
  paragraph and `PayPal` as visible text.
- Reference pickup time chips were `08:30 AM EST` through `09:30 AM EST` in the
  fresh capture, while local `mockBag.ts` hard-codes `07:15` through `08:15`.
  Reference copy also said the restaurant opens at `08:15 AM EST`; earlier docs
  recorded `07:00 AM EST`. Treat time text as data-driven, not fixed copy.
- Reference uses MapKit-style canvas pins and licensed product photography. The
  local implementation uses `MapSurface` with selected mock-store pins and
  `FoodIllustration` art.
- Local state is in-memory only and resets on full reload; the reference retained
  the previously added bag line across navigation in the observed session. Do
  not infer a backend contract from this observation.

Implementation outcome for these gaps:

1. `mockBag.ts` now exposes `pickupContext` and observed time chips;
   `BagPresenter` reads them instead of hard-coded 07:00/07:15 copy.
2. Signup benefits are numbered with the fresh-reference copy, `Order with` is
   a disabled control, and PayPal is an icon-only disabled button with
   `aria-label="PayPal"`. All payment controls remain disabled.
3. Original assets and the provider-agnostic `MapSurface` remain behind the same
   component slots; no licensed reference media are copied.

Pickup times and store hours are still mock data and can change when a service
contract is available.
