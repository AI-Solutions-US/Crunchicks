# Rewards Backend

## Status

Rewards account, balance, earning, eligibility, and redemption services are
target features. Current points, tiers, and account UI are mock state; no
production rewards rules or identity integration exist.

## Responsibilities

- Provide the authenticated customer's balance and available rewards.
- Record points earned from qualifying, confirmed orders.
- Validate reward eligibility and redemption against current account/order
  state.
- Maintain an auditable points/reward ledger and prevent duplicate earning or
  redemption.
- Return backend-calculated reward outcomes to the storefront.

## Operations to contract

- Read rewards summary and eligible rewards.
- Read paginated points/reward history.
- Validate or quote a reward redemption against a cart/order.
- Apply a redemption only as part of the approved order transaction.

## Rules and dependencies

- Authentication/account ownership is required for customer-specific data.
- The backend is authoritative for points, tier, expiry, earning, and
  redemption.
- Use idempotent order-to-ledger processing; do not award points from a
  frontend success state.
- Define transactional behavior with checkout before enabling redemption.

## Unresolved decisions

- Earning rates, qualifying spend, tiers, expiration, adjustments, and
  exception handling.
- Reward catalog, redemption limits, stacking with offers, and rollback on
  cancellation/refund.
- Whether CMS staff can configure rewards and which roles may do so.
- Identity provider and account merge policy.
