# Rewards: points of customers

Status: **Done** (part 2 of the [plan](../rewards-plan.md#build-order), 2026-12-29). Points
can be earned and seen, but not used yet. Nobody can earn before
[online ordering is on](../../checkout/backend/orders.md#master-switch), because orders cannot
be placed. Code: `backend/app/features/rewards/points.py`,
`backend/app/features/orders/`, `frontend/src/features/rewards/`,
`frontend/src/features/cms/components/RewardCustomers.tsx`. Tests:
`backend/tests/test_reward_points_api.py`.

## How it works

**Earning**

- The points of an order are fixed when it is placed: the price before tax times the rate,
  rounded down. Later changes to the settings do not change them.
- They are added when staff mark the order **Picked up** (`completed`), in the same database
  batch as that change. Doing it twice adds nothing. A cancelled order earns nothing.
- The daily limit counts orders placed on one day in the restaurant's time zone, without
  cancelled ones. Two orders placed at the same moment cannot pass it.
- Guests earn nothing, and get nothing later for orders placed as a guest.

**Expiry**

- All points expire together, the set number of days after the last completed order or the
  last time staff added points.
- There is no scheduled job. Expired points are taken off, with an entry in the history,
  when someone reads the balance.
- Nothing expires while the program is off. Turning it on gives everyone the full time
  again. If an admin shortens the time, everyone keeps their points for at least 30 more
  days, unless they would have expired sooner anyway.

**Staff**

- Admins find a customer by email in the CMS under **Rewards**, see the newest 50 changes,
  and add or remove points with a reason. A balance cannot go below zero.
- Customers see "Added by Crunchicks" or "Removed by Crunchicks", never the reason or who
  did it. The reason is not in the activity log either, because it is free text.

**Where customers see points**

| Page | What |
|---|---|
| Bag | "You will earn 59 points", or for guests "Log in to earn 59 points" |
| Order | "You will earn", then "You earned". Only the customer who placed it sees this, not others with the link |
| `/account` | Balance, expiry date, and history |
| `/rewards` | Balance, and points to the next reward |

## Endpoints

| Endpoint | Who | Body | Result |
|---|---|---|---|
| `GET /api/v1/account/rewards` | Customer | none | `{ enabled, points, expiresAt }` |
| `GET /api/v1/account/rewards/history?before=` | Customer | none | `{ items[], nextBefore }`, newest first, 20 per page |
| `POST /api/v1/cms/rewards/accounts/find` | Admin | `{ email }` | Customer, balance, and entries. A `POST`, so emails stay out of logs |
| `POST /api/v1/cms/rewards/accounts/{customerId}/adjustments` | Admin | `{ points, reason, expectedBalance }` | The same, after the change. Points below zero remove |

The quote and the order also return `rewardPoints`; see
[orders](../../checkout/backend/orders.md#api).

| Error | When |
|---|---|
| `404 customer_not_found` | No customer has this email address |
| `409 edit_conflict` | The balance is not `expectedBalance` any more. This also stops a repeated request |
| `422 invalid_edit` | Zero points, or more than the customer has |

Audit action: `reward_points.adjusted`, with the customer and the number of points.

## Data

Schema: `backend/migrations/0012_reward_points.sql`.

- `reward_ledger_entries` is the record and is only added to. `reward_accounts` holds a copy
  of its sum, changed in the same batch; the tests check that they match.
- `orders.reward_points` is what the order earns, or empty.
- `reward_program.expiry_not_before` is the earliest moment any points expire.

## Still open

- Points do not check payment, because there is none yet. When payment is built, an order
  must be paid before it can earn, and a refund must take its points back.
- Using points in the bag is part 3.
