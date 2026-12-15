# Cart Backend

## Status

The bag is kept in the browser and priced by the backend; see
[`../../checkout/backend/orders.md`](../../checkout/backend/orders.md). A bag
stored on the server, as described below, is not implemented and not needed for
pickup orders.

## Responsibilities

- Create/read/update a customer's cart and its configured lines.
- Add, edit, remove, and quantity-update lines.
- Revalidate each product configuration against the selected catalog and
  restaurant.
- Produce authoritative quotes for prices, discounts, fees, taxes, and totals
  from approved rules.
- Preserve the selected restaurant and fulfillment context on the cart/line
  as required by the confirmed multi-store rule.
- Associate guest carts with authenticated accounts only under an approved
  merge policy.

## Operations to contract

- Create or retrieve the current cart.
- Add a configured product line.
- Update/remove a line and change quantity.
- Read a refreshed cart quote.
- Transfer/merge an anonymous cart after sign-in, if approved.

Exact API paths, ownership model, and payloads must be defined before client
integration. Use the versioning and security boundaries in
[`../../../architecture/system-integration.md`](../../../architecture/system-integration.md).

## Rules

- The server validates modifier selection cardinality, product/store
  availability, price, discounts, and totals on every write/quote.
- Do not trust a client-supplied unit price, line total, tax, or discount.
- Keep configured line snapshots sufficient to show the chosen product,
  variant, modifier labels/quantities, and quote without depending on mutable
  catalog labels.
- Use explicit transaction ownership and idempotency for retryable writes.
- Do not silently restore mock cart data when an API request fails.

## Dependencies and unresolved decisions

- Resolve whether carts may contain multiple restaurants and how pickup,
  delivery, fees, and checkout are grouped.
- Define guest-cart identity, sign-in merge, persistence lifetime, and expiry.
- Define authoritative pricing, tax, fee, coupon, and quote-expiration rules.
- Define concurrent update and duplicate-submission behavior.
- Align line-item snapshots with the menu configuration model and order
  history retention policy.

The current frontend cart limitations are documented in
[`../frontend/README.md`](../frontend/README.md) and
[`../../bag/frontend/README.md`](../../bag/frontend/README.md).

The candidate D1 schema stores cart headers in `carts` and configured lines in
a separate `cart_lines` table because no approved per-cart line limit exists.
Neither table is migrated yet; see the
[platform database draft](../../../architecture/database-schema-draft.md#4-cart-and-configuration)
and the [D1 persistence README](../../foundation/backend/database/README.md).
