# Pickup Orders

## Status

Implemented: server-side totals, guest and account pickup orders, tracking,
order history, and the restaurant's order list. Placing orders is **switched
off** by default until online payment exists; see "Master switch".

## API

| Request | Who | Result |
|---|---|---|
| `POST /api/v1/orders/quote` `{ restaurantId, items }` | Anyone | Prices, tax, total, issues per line, pickup times, and `rewardPoints` |
| `POST /api/v1/orders` | Guest or customer | `201` order; `409` `ordering_unavailable`, `bag_invalid`, `pickup_time_unavailable`, `total_changed`; `429` |
| `GET /api/v1/orders/{id}` | Anyone with the link | Order and its status history, without contact details. `rewardPoints` only for the signed-in customer who placed it |
| `GET /api/v1/account/orders?before=` | Customer | Own orders, newest first, 20 per page |
| `GET /api/v1/cms/restaurants/{id}/orders?active=` | Staff | Open or finished orders, up to 100 |
| `PUT /api/v1/cms/orders/{id}/status` `{ current, status }` | Staff | Next status; `409` if it already changed |
| `GET`/`PUT /api/v1/cms/restaurants/{id}/ordering` | Staff / admin | Tax rate, preparation time, pickup hours, on/off |

## Design

- **The bag stays in the browser** and holds product and option IDs only. Every
  price comes from the quote. The bag follows the selected restaurant; items it
  does not sell are marked and block the order.
- **Placing an order** prices the bag again. `expectedTotal` is what the
  customer saw; if it differs the order is refused, never charged differently.
- **No duplicates:** the browser sends an `idempotencyKey`, unique in D1. A
  repeated request returns the first order.
- **Snapshots:** an order keeps its names, prices, tax rate, and restaurant
  address. Menu imports and removed restaurants do not change it.
- **Order link:** the ID is random and works like a key, so the page shows no
  name or phone number.
- **Statuses:** `received` → `preparing` → `ready` → `completed`, or `cancelled`
  by staff from any open status. `order_events` records each change and who made
  it.
- **Tax:** one rate per restaurant on the whole subtotal, rounded half up to the
  cent.
- **Pickup times:** every 15 minutes for the current opening period, or the next
  one today, after the preparation time, in the restaurant's time zone.
- **Points:** `rewardPoints` is what the order earns, or empty. It is fixed when the order is
  placed and added when it is completed; see [points](../../rewards/backend/points.md).
- **Throttling:** 10 orders per address within 15 minutes.
- The staff list refreshes every 15 seconds and the tracking page every 20.

Schema: `backend/migrations/0004_orders.sql`; `0012_reward_points.sql` adds `reward_points`.

## Setting up a restaurant

In the CMS under **Restaurants**, an admin saves the sales tax, preparation
time, and hours, and ticks "Accept online orders". Until then the bag shows no
total. These settings survive CSV imports unless the restaurant is removed. The
`hours` text in the restaurants CSV is display only.

## Master switch

`CRUNCHICKS_ORDERING_ENABLED` (in `backend/wrangler.jsonc`, default `"false"`)
must be `"true"` before anyone can place an order. With it off the bag still
shows real totals and says ordering is coming soon. To try ordering locally:

```bash
uv run --no-project --with workers-py==1.17.10 pywrangler dev --var CRUNCHICKS_ORDERING_ENABLED:true
```

## Not included

Payment, refunds, delivery, tips, discounts, orders for another day, two opening
periods in one day, cancelling by the customer, and notifications. Items with a
different tax treatment are not supported. How long orders are kept is
undecided.
