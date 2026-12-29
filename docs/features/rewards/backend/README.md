# Rewards Backend

## Status

The settings and the reward list are built, in the CMS and on `/rewards`; see
[`reward-list.md`](./reward-list.md). Balances, earning, expiry, history, and changes by
staff are built too; see [`points.md`](./points.md). Using points is not built yet.

The rules and endpoints for the rest are proposed in
[`rewards-plan.md`](../rewards-plan.md), based on
[how Popeyes does it](../reference-research.md). The rate, reward list, expiry, and
limits are CMS settings, because the owner does not know the final values yet.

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

The [plan](../rewards-plan.md#starting-values) suggests an answer to most of these.

- Earning rates, qualifying spend, tiers, expiration, adjustments, and
  exception handling.
- Reward catalog, redemption limits, stacking with offers, and rollback on
  cancellation/refund.
- Whether guest orders can earn points later, once the customer has an account.
