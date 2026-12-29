# Offers and Promotions Backend

## Status

Offer display, promo-code validation, and redemption are target backend
features; nothing is built yet. With API data `/offers` says offers are coming
soon. The cards and promo feedback exist with mock data only.

## Responsibilities

- Serve published, active offers and their terms.
- Validate promotional codes against cart, restaurant, fulfillment,
  schedule, account, and stacking rules where applicable.
- Return a server-calculated discount/eligibility result.
- Apply a valid promotion atomically with the cart/order quote or submission.
- Prevent duplicate or expired redemptions.

## Operations to contract

- Read active offers for a requested store/context.
- Validate a code against the current cart and return a typed result.
- Apply/reserve/redeem an offer at the approved checkout stage.
- Read or administer offer content through authorized CMS operations.

## Rules and dependencies

- The frontend must never compute or authorize a discount.
- Treat user-entered codes as untrusted input; return clear validation errors
  without leaking private campaign rules.
- Coordinate eligibility and stacking with cart, rewards, and checkout.
- CMS publishing/authorization is required before a promotion is public.

## Unresolved decisions

- Discount types, stacking order, limits, minimum spend, location/channel
  eligibility, time zones, redemption caps, and rollback behavior.
- Whether offers are public, personalized, rewards-linked, or restaurant
  specific.
- Source of truth, publishing workflow, and audit requirements.
