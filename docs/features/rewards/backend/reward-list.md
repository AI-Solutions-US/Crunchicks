# Rewards: settings and reward list

Status: **Done** (part 1 of the [plan](../rewards-plan.md#build-order)). Customers can see
the rewards and [earn points](./points.md), but cannot use points yet. Code: `backend/app/features/rewards/`,
`frontend/src/features/cms/components/CmsRewards.tsx`,
`frontend/src/features/rewards/`. Tests: `backend/tests/test_rewards_api.py`.

## How it works

- Admins open **Rewards** in the CMS. The settings and their limits are in the
  [plan](../rewards-plan.md#starting-values). The program starts off, with an empty list.
- A reward is one size of a product, and the points it needs. Its name and photo come from
  the menu, so they are never out of date. A product and size can be a reward once.
- The form shows what a customer spends on orders before they get the reward free, and its
  normal price. That price is the lowest one at any restaurant.
- Rewards are hidden, not deleted. Those with the same points can be put in order.
- `/rewards` shows the list while the program is on and has a reward customers can see.
  Otherwise it says that rewards are coming soon. Changes show at once.
- Customers do not see a reward that is hidden, whose product is hidden or gone from the
  menu, or that no restaurant sells. The CMS says which of these it is.
- While online ordering is off, the page says that points have not started. When it is on,
  the page says that customers can collect points now and use them soon.
- The limit of free rewards per order is saved and shown, but nothing uses it until part 3.

While rewards are on, customers earn points as soon as online ordering is on.

## Endpoints

| Endpoint | Who | Body | Result |
|---|---|---|---|
| `GET /api/v1/rewards` | Anyone | none | The settings, `earning` (whether orders placed now earn points), and `items[]`, fewest points first; no items while the program is off |
| `GET /api/v1/cms/rewards` | Admin | none | `{ program, items[], prices[] }`, hidden rewards included |
| `PUT /api/v1/cms/rewards/program` | Admin | All settings, `updatedAt` | The settings |
| `POST /api/v1/cms/rewards` | Admin | `{ productId, variantId, points, published }` | The reward |
| `PUT /api/v1/cms/rewards/{id}` | Admin | The same, with `updatedAt` | The reward |
| `PUT /api/v1/cms/rewards/order` | Admin | `{ ids[] }`, every reward | `204` |

| Error | When |
|---|---|
| `404 reward_not_found` | The reward does not exist |
| `409 edit_conflict` | Someone else saved first, or the list to reorder is not complete |
| `409 reward_exists` | The product and size are already a reward |
| `422 invalid_edit` | The product or size is not on the menu |

Audit actions: `reward_program.updated`, `reward.created`, `reward.updated`,
`reward.reordered`.

Schema: `backend/migrations/0011_rewards.sql`, tables `reward_program` and `rewards`.
