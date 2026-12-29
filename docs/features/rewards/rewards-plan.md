# Rewards: plan for Crunchicks

Status: **Parts 1 and 2 are built:** the settings and
[reward list](./backend/reward-list.md), and [earning points](./backend/points.md). Using
points is still a plan. The rules come from [how Popeyes does it](./reference-research.md). This
is step 6 of the [implementation plan](../../implementation-plan.md).

## What we build

Customers with an account earn points on pickup orders and swap them for free menu
items. Admins set the rate and the reward list in the CMS, so changing a reward never
needs a developer.

**First version:** points on online orders, a reward list by level, redeeming in the
bag, points history, and a CMS section for all of it.

**Later:** bonus points, birthday and welcome rewards, challenges, tiers, points in
the restaurant, and claiming receipts. The table at the end says what each needs.

**Must not happen:** points without a paid order, the same points spent twice, or a
customer paying a different total than the bag showed.

## Starting values

The owner does not know the final values yet, so all of these are settings that admins
change in the CMS (owner's request, 2026-12-29). The program starts switched off with the
values below, and an admin turns it on when they are right.

| # | Setting | Starting value | Allowed | Why |
|---|---|---|---|---|
| 1 | Earning rate | 10 points per $1 | 1 to 100 | Same as Popeyes, and the demo page already says it |
| 2 | Reward list and points | Empty; the list below is a guide | 1 to 100,000 points each | Same levels as Popeyes |
| 3 | Expiry | All points, 180 days after the last completed order | 30 to 3,650 days | Same as Popeyes |
| 4 | Free rewards per order | 1 | 1 to 20 | Popeyes has no maximum. One keeps the cost predictable at the start. |
| 5 | Orders per day that earn | 3 | 1 to 50 | Same as Popeyes |

**Free rewards per order** limits how many free items one order can hold. A customer with
900 points can take one 300-point reward now and keep 600 points, not three at once.
**Orders per day that earn** limits abuse: more orders the same day are fine, but earn
nothing.

Counting is fixed, not a setting: the amount paid for items before tax, rounded down
to whole points. Reward items earn nothing, but paid extras on them do.

### Suggested reward list

Prices are from
[`crunchicks-menu.csv`](../../../backend/catalog/crunchicks-menu.csv), which still
awaits client approval. "Back" is the menu price divided by the spend needed.

| Points | Reward | Menu price | Spend needed | Back |
|---|---|---|---|---|
| 300 | Small Cajun or plain fries | $4.49 | $30 | 15% |
| 300 | Flat or pita bread, 2 pc | $2.99 | $30 | 10% |
| 600 | Crispy chicken sandwich | $5.89 | $60 | 10% |
| 900 | Tender 3 pc combo | $9.89 | $90 | 11% |
| 1200 | Crispy chicken sandwich combo | $11.89 | $120 | 10% |

The real cost to the restaurant is lower, because ingredients cost less than the menu
price. The demo's tiers (150, 300, 450) are invented and go away.

## What customers see

```text
/rewards, signed in           Bag                         /account points history
+------------------------+   +------------------------+   +------------------------+
| 640 points             |   | Tender 5 pc     $11.89 |   | 640 points             |
| o-----O------o-----o   |   | Fries, small      Free |   | Expire Jun 27, 2027    |
| 300  600    900  1200  |   |   Reward, 300 points   |   |                        |
| 260 to the next level  |   |                        |   | Order 1042       +118  |
|                        |   | Subtotal        $11.89 |   | Fries, small     -300  |
| 300                    |   | You will earn 118      |   | Order 1031       +240  |
| [Fries]  [Flat bread]  |   +------------------------+   +------------------------+
| 600                    |
| [Sandwich]             |
| 900  (locked)          |
+------------------------+
```

- **Signed out:** the existing campaign page, with the real reward list. Its buttons
  open sign-up.
- **Reward card:** photo from the menu, name, and points. Without enough points it says
  how many are missing.
- **Redeem:** needs a selected restaurant that sells the item. It opens the product's
  options, then adds it to the bag as a free line. Paid extras are charged.
- **Bag:** the server says if the reward cannot be used and why. Signed-out visitors
  can keep the item at the normal price or sign in.
- **Order page:** "You will earn 118 points", then "You earned 118 points" once the
  order is completed. Because guests can open this page by link, points show only to
  the signed-in owner.
- **Guests** earn nothing. Points are not added later to an order placed as a guest,
  because email addresses are not verified yet.

## What staff see

A new **Rewards** section in the CMS, for admins only.

```text
Rewards
  [ ] Rewards are on
  Points per $1                  [ 10  ]
  Points expire after (days)     [ 180 ]
  Free rewards per order         [ 1   ]
  Orders per day that earn       [ 3   ]
                                 [ Save ]
```

| Part | Contents |
|---|---|
| Program | On/off, points per $1, days until expiry, earning orders per day, rewards per order |
| Rewards | List grouped by points: photo, name, points, published or hidden. Add, edit, reorder. |
| Customers | Find by email, see balance and history, add or remove points with a required reason |

- A reward picks a product and size from the menu, so its name, photo, and options stay
  correct. A reward whose product is gone from the menu is marked and not shown to
  customers.
- The form shows the menu price and spend needed next to the points, as in the table
  above.
- Turning the program off stops earning and redeeming. Balances stay. Nothing expires while
  it is off, and turning it on again gives everyone the full expiry time.
- Changing the expiry never removes points at once: when it gets shorter, everyone has at
  least 30 days from the change.
- Changing the rate or the daily limit applies to orders placed afterwards.
- Adding points for a customer starts their expiry time again; removing points does not.
- The order list marks reward items, so the kitchen and counter know they are free.

## Backend rules

1. **Spending:** points leave the balance when the order is placed, in the same database
   batch as the order. If the balance is too low the whole batch fails and there is no
   order.
2. **Earning:** the points of an order are fixed when it is placed, so customers get exactly
   what they were shown, even if a setting changes or the program is turned off later. They
   are added when staff mark the order `completed`, in the same batch as that status change.
   The daily limit counts the orders a customer places per day, in the restaurant's time
   zone, without cancelled ones.
3. **Cancelling:** spent points come back in the same batch as `cancelled`. If they would
   have expired meanwhile, they come back anyway and last another full expiry time.
4. **Refund after completion:** the points earned are taken back, down to zero but never
   below. This arrives with refunds in step 3 of the implementation plan.
5. **Expiry:** checked when an account is read or used, so no scheduled job is needed. An
   expiry is written to the history like any other change.
6. **Prices:** the bag sends only a reward ID. The server checks the reward, the balance,
   and the restaurant, and sets the price of that item to zero. `expectedTotal` works as
   today.
7. **No duplicates:** the ledger allows one earning entry, one refund entry, and one
   return entry per order. Repeating a request changes nothing.

### Tables

The first two tables are in `0011_rewards.sql`, the others in `0012_reward_points.sql`.

| Table | Contents |
|---|---|
| `reward_program` | One row: on/off, rate, expiry days, daily limit, rewards per order, `updated_at`, and the earliest time any points expire (set when the program is turned on or the expiry gets shorter) |
| `rewards` | Product ID, size ID, points, position, published, `updated_at` |
| `reward_accounts` | Customer ID, balance (never below 0, enforced by the database), last activity |
| `reward_ledger_entries` | Append-only: customer, kind (`earned`, `spent`, `returned`, `refunded`, `expired`, `adjusted`), points, order ID, reason, time |

`orders` also has `reward_points`, the points the order earns. In part 3 a reward line in `items_json` keeps its reward
ID and points. The balance is a stored copy for speed; the ledger is the record, and a test
checks that they match. Rewards have no foreign key to the menu, because an import replaces
menu versions.

### Endpoints

Built endpoints are described in [`reward-list.md`](./backend/reward-list.md) and
[`points.md`](./backend/points.md); this is the whole plan.

| Endpoint | Who | Result |
|---|---|---|
| `GET /api/v1/rewards` | Anyone | Program and published rewards; with `restaurantId` from part 3, also whether that restaurant sells them |
| `GET /api/v1/account/rewards` | Customer | Balance, expiry date |
| `GET /api/v1/account/rewards/history?before=` | Customer | Ledger, newest first |
| `POST /api/v1/orders/quote`, `POST /api/v1/orders` | As today | Items may carry `rewardId`; the quote also returns points used and points to earn |
| `GET /api/v1/cms/rewards` | Admin | Settings, rewards, and menu prices |
| `PUT /api/v1/cms/rewards/program` | Admin | Settings |
| `POST /api/v1/cms/rewards`, `PUT /api/v1/cms/rewards/{id}` | Admin | Rewards; hide instead of delete |
| `PUT /api/v1/cms/rewards/order` | Admin | Positions |
| `POST /api/v1/cms/rewards/accounts/find` | Admin | Balance and history of the customer with this email; a `POST`, so emails stay out of logs |
| `POST /api/v1/cms/rewards/accounts/{customerId}/adjustments` | Admin | Add or remove points |

| Error | When |
|---|---|
| `409 edit_conflict` | Someone else saved first, as elsewhere in the CMS |
| `409 not_enough_points` | The balance changed since the quote |
| `409 reward_unavailable` | Hidden, not sold at this restaurant, or the program is off |
| `422 invalid_edit` | The product or size does not exist, or points are not above zero |

Audit actions: `reward_program.updated`, `reward.created`, `reward.updated`,
`reward.reordered`, `reward_points.adjusted`.

## Approaches considered

| Approach | For | Against |
|---|---|---|
| **Our own ledger, rewards point at menu items (recommended)** | Fits the current orders, menu, and CMS; no extra cost; spending is safe in one batch | We build and maintain it |
| A loyalty service | Tiers, campaigns, and messages ready made | Monthly cost, a second system holding customer data, and spending can no longer be in the same batch as the order |
| Discount codes for points | Reuses offers from step 5 | Offers do not exist yet, and codes can be shared or lost |

## Build order

Each row is one pull request.

| # | Scope | Can start |
|---|---|---|
| 1 | Tables, program and reward list in the CMS, real list on `/rewards` | **Done** (2026-12-29) |
| 2 | Earning, expiry, balance and history, adjustments | **Done** (2026-12-29). Nobody earns until payment (step 3) lets ordering open |
| 3 | Redeeming in the bag, order page, and staff order list; spent points come back when an order is cancelled | Now |

Done means: tests cover two orders spending the same points at once, a repeated request,
cancelling, expiry, the daily limit, and a non-admin being refused; and the flow was
checked in a browser from order to redeemed reward.

## Later, and what each needs

| Feature | Needs first |
|---|---|
| Welcome reward | Verified email (step 9), or people open many accounts |
| Birthday reward | Verified email and a birthday field in the profile |
| Bonus points, challenges, happy hour | Offers (step 5), whose conditions they share |
| Expiry reminder | Email (step 9) |
| Combining a reward with a promo code | Offers (step 5) and the owner's rule |
| Points in the restaurant, claiming receipts | Knowing the restaurants' till system; it is not documented |

Before launch, the owner also needs approved program terms. Popeyes' terms include a
California privacy notice for loyalty programs, so a lawyer should check whether
Crunchicks needs one.
