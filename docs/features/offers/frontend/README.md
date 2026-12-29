# Offers Frontend

## Scope

With API data `/offers` only says that offers are coming soon. The rest of this
document describes the mock demo, which provides:

- Location banner and rewards sign-up banner
- Image-led offer cards with badges, price labels, and pickup links
- Promo-code entry in a modal dialog
- Mock offer feedback and location callback links
- Apply-offer route

## Components

- `OfferCard`: artwork-first card with stacked offer tags overlaid on the top
  of the artwork, title, description, optional price label, and "Pick Up" link.
- `PromoCode`: client modal that opens from "Have a Promo Code?" and renders
  mock validation feedback.
- `OffersPresenter`: composes the sign-up banner, heading, promo-code entry,
  and responsive offer grid.
- `OffersContainer`: resolves typed mock offers.

## Related documents

- [`../backend/README.md`](../backend/README.md): offer publication,
  validation, redemption, and CMS dependencies
- [`visual-refinements.md`](./visual-refinements.md): image-first card
  structure, stacked tags over artwork, spacing, radius, and icon requirements
- [`../../foundation/frontend/ui-refinements.md`](../../foundation/frontend/ui-refinements.md):
  cross-cutting interaction states, Google Material icons, radius and spacing

## Hook

`useOfferCode` owns local code input and mock validation feedback. It does not
validate or redeem real coupons.

## Data and Service

`Offer` includes `badges?: string[]` and keeps the legacy `badge?: string`
field for compatibility. `OfferCard` computes
`const tags = offer.badges ?? (offer.badge ? [offer.badge] : [])`, so mock data
can carry one or multiple tags. `offerService` exposes async-compatible
`getOffers()` and `getOfferById()` functions.

The current demo does not perform coupon redemption, loyalty reward, payment,
or purchase actions. Production offer validation/redemption is a backend
responsibility.

## Interactions

- Offer pickup links route to the store locator with `/offers` as the
  callback.
- The promo-code modal can be dismissed with its close button or backdrop.
- Submitting a non-empty code shows mock availability guidance. `/offers/apply`
  shows this dialog with API data too, although codes do nothing; no page links to
  it.

## Known Limitations

Offer prices and availability are not location-gated by real data. Campaign
copy and artwork are original approximations based on the reference capture.
The image-first/stacked-tag card treatment is implemented with the
`--sun` token and `4px` CTA radius; artwork uses original illustrations
rather than licensed campaign photography. See
[`visual-refinements.md`](./visual-refinements.md).
