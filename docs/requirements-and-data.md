# Crunchicks Platform: Requirements and Data

As of 2026-12-29. This is a summary. Each section links to the detailed project
document behind it.

## 1. Overview

Crunchicks is a full-stack restaurant ordering platform with two parts:

- **Storefront** for customers: find a restaurant, browse the menu, customize
  items, place pickup orders, track them, and manage an account.
- **CMS** at `/cms` for staff: manage restaurants, products, options, prices
  and orders.

Pickup ordering, customer accounts and the CMS work against the backend today.
**Online ordering is switched off until payment is connected**, so nobody can
place an order that is never paid for.

The storefront's layout and interactions follow the Popeyes ordering site as a
reference. Popeyes informs interaction patterns only. The menu, prices, brand
and copy are Crunchicks' own. The menu is transcribed from client menu-board
images. The owner confirmed the prices that differed between the boards; the
[assumptions](../backend/catalog/README.md#assumptions) about options are **not
yet client-approved**.

## 2. Requirements and status

| Area | Requirement | Status |
|---|---|---|
| Restaurant discovery | Search, select and change a restaurant; pickup or delivery mode | Works with text search. No map, geocoding or near-me yet |
| Menu | Categories, full menu sections, sticky navigation, product detail | Done (demo catalog) |
| Product customization | Option groups, required choices, extra prices, quantity, edit from bag | Done. The Crunchicks menu files have options for 19 products; the demo seed for 5 |
| Bag | Add, edit, remove items; server-calculated prices and totals | Done for pickup. The bag is saved in the browser |
| Customer accounts | Register, log in, profile | Done. Email verification and password reset wait for a domain |
| Pickup orders | Place an order, pick a pickup time, order history, live tracking | Built, switched off until payment |
| Payment | Stripe hosted checkout, verified webhooks, refunds | Not started; needs Stripe keys |
| Delivery | Address, quote, courier dispatch and status | Not started; needs courier choice |
| Offers and promo codes | Server-applied discounts managed in the CMS | Not started. The page says "coming soon"; a mock exists with demo data only |
| Rewards | Points ledger, earn on orders, redeem | Partly built: settings, reward list, earning, balance, and history. Using points not started |
| CMS: staff | Sign-in, admin and editor roles, managing accounts | Done. Editors can move orders along; everything else is read-only for them |
| CMS: orders | Order list per restaurant, status changes | Done |
| CMS: restaurants | Add, edit, hide; tax rate, prep time, hours, accept online orders | Done |
| CMS: products and options | Add, edit, hide products; edit option groups and choices | Done (admins only) |
| CMS: prices | Price and availability per restaurant | Done |
| CMS: shared choices | Lists of sauces, sides and drinks used by several products | Done |
| CMS: rewards | Points settings, which menu items customers get for points, and adding or removing a customer's points | Done (admins only) |
| CMS: CSV import | Bulk import of restaurants, menu and prices; restore an earlier menu | Done |
| CMS: images | Upload product and category photos, or make them with AI | Done. The AI service has not been tried for real yet. Offer images wait for offers |
| CMS: Food Studio | Ingredients, their photos, and how a dish comes apart | Done |
| CMS: combinations, promotions | Manage combos and promotions | Mock screens only |
| Audit log | CMS changes recorded | Done; admins read it under Activity |
| Supporting pages | FAQ, support, company, legal, nutrition, gift cards | Pages exist. The legal pages are drafts, and there is no nutrition or allergen data |
| Catering | | Out of scope |
| Multi-store bag | One bag across several restaurants | Not planned until the client confirms the rule |

Details: [implementation plan](./implementation-plan.md),
[system integration](./architecture/system-integration.md).

## 3. Decisions already made

| Date | Decision |
|---|---|
| 2026-12-13 | Database is Cloudflare D1 (replaced MongoDB) |
| 2026-12-13 | Demo catalog from the client menu images is accepted for development, not for release |
| 2026-12-15 | Cloudflare Workers Paid plan ($5/month) |
| 2026-12-15 | Stripe hosted checkout for payment |
| 2026-12-15 | Customers sign in with email and password |
| 2026-12-15 | Pickup plus a courier service for delivery |
| 2026-12-15 | Guests may order without an account |
| 2026-12-17 | Only admins use the CMS forms; editors are read-only |
| 2026-12-17 | CMS edits change the live menu immediately; conflicting edits are rejected |

### Order rules in the current build

- Statuses: received → preparing → ready → completed, or cancelled by staff
- Tax: one rate per restaurant on the whole subtotal, rounded half up to the cent
- Pickup times: every 15 minutes in today's opening period, after the prep time,
  in the restaurant's time zone
- Limit: 10 orders per address within 15 minutes
- Not supported yet: orders for another day, two opening periods in one day,
  customer cancellation, tips, notifications

Details: [orders](./features/checkout/backend/orders.md),
[CMS catalog editing](./features/cms/backend/catalog-editing.md).

## 4. Data we have

### Crunchicks menu files

[`backend/catalog/`](../backend/catalog/README.md) holds the menu, the product
options, and the two Rochester restaurants (355 Child St and 3759 Dewey Ave),
ready for the CMS import. It also records where each fact came from. The live CMS
is where the menu is changed now, so it can differ from these files.

### Demo catalog (development seed)

| Item | Count |
|---|---|
| Demo restaurants | 3 (addresses and hours are placeholders, not real stores) |
| Menu categories | 9 |
| Products | 40 |
| Store prices | 225 (all three stores share the same prices) |
| Products with option groups | 5: Loaded Fries, Shawarma, Classic Rice Platter, Crunchicks Rice Platter, Classic Nuggets |

### Client menu-board images

Six images received on 2026-12-11, stored in
[`reference/client-provided-images/menu`](./reference/client-provided-images/menu).
Three are low-resolution layout sheets and three are designed boards.
They cover:

**Combo meals (12)**

| # | Product | Prices shown |
|---|---|---|
| 1 | Classic Tender | 3 pc combo $9.89 / only $3.89; 5 pc combo $11.89 / only $5.89 |
| 2 | Classic Whole Wing | 3 pc combo $9.89 / only $3.89; 5 pc combo $11.89 / only $5.89 |
| 3 | Classic Party Wing | 6 pc combo $11.89 / only $5.89; 12 pc combo $17.89 / only $11.89; 24 wings only $23.89 |
| 4 | Shawarma (Classic or Spicy) | Combo $16.89; only $10.89 |
| 5 | Classic Rice Platter | Combo $16.89; only $10.89 |
| 6 | Crunchicks Rice Platter | Combo $16.89; only $10.89 |
| 7 | Loaded Fries | Only $10.89; combo **conflicts**: $16.89 vs $10.89 |
| 8 | Classic Nuggets | 6 pc combo $9.89 / only $4.39; 10 pc combo $11.89 / only $6.39 |
| 9 | Crispy Chicken Sandwich | Combo $11.89; only $5.89 |
| 10 | Cajun Butterfly Shrimp | Combo $11.89; only $7.89 |
| 11 | Haddock Fish | Combo $17.89; 8 oz only $12.89 |
| 12 | Fish Sandwich | Combo $14.89; only **conflicts**: $9.89 vs $8.89 |

Protein choices on Shawarma, Classic Rice Platter and Loaded Fries: grilled
chicken, crispy chicken, falafel, lamb (+$3), beef (+$3).

**Family meals**

| Portion | Meal | Includes | Chicken only |
|---|---|---|---|
| 8 pc | $22.99 | 1 large side, 3 biscuits, 3 sauces | $9.99 |
| 12 pc | $35.99 | 2 large sides, 4 biscuits, 4 sauces | $13.99 |
| 16 pc | $49.99 | 3 large sides, 5 biscuits, 5 sauces | $17.99 |

**Kids' meals:** 2 Tender Meal, 4 Nuggets Meal, 2 Wings Meal, $7.99 each.

**Sides** (small / large unless noted): Cajun Fries $4.49 / $7.99, Plain Fries
$4.49 / $7.99, Cheesy Fries $6.99 / $9.99, Beans and Rice $4.99 / $8.99, Mash
Potato $4.99 / $8.99, Classic Rice $4.49 / $7.99, Flat Bread 2 pc $2.99 / 4 pc
$5.99, Pita Bread 2 pc $2.99 / 4 pc $5.99, Falafel 6 pc $5.99 / 12 pc $10.99.

**Drinks:** canned drinks $3.99 (Coke, Diet Coke, Sprite, Dr Pepper, Fanta
Strawberry, Fanta Orange), bottled water $1.99, smoothies $5.99 (mango,
strawberry, orange), milkshakes $5.99 (vanilla, chocolate, strawberry, cookies
& cream).

**Desserts:** Classic Cheese Cake $4.99, Funnel Cake Fries $4.99, Dubai
Chocolate Strawberry Cup $7.99 / $15.99, Beignets 3 pc $5.99 / 6 pc $11.49.

**Sauces (no prices shown):** Spicy Garlic, Louisiana Hot, Buffalo, Creamy
Chipotle, Boss, Hot Honey, BBQ, Garlic Sauce, Garlic Parmesan, Country Sweet,
Honey Mustard, White Sauce, Cocktail, Tartar.

The images show no store, effective date or tax treatment.

Full transcription: [client menu evidence](./features/menu/backend/database/client-menu-evidence.md).

### Live Crunchicks online ordering (partial)

Seen once through the Rochester store's DoorDash ordering page (355 Child St,
Rochester, NY). Categories: Most Ordered, Combos, Family Meals, Wings, Tenders,
Shawarma's & Bowl, Sides Items, Desserts, Drinks, Limited Time Offer, Sauces.
Some item options were captured (for example two flavor choices on 12 pc
wings). Automated research is blocked by a Cloudflare check, so this sample is
incomplete. Details: [catalog research](./features/menu/frontend/catalog-research.md),
[options research](./features/menu/backend/database/crunchicks-options-research.md).

### Design reference

Observed Popeyes layout, components, interactions, animations and responsive
behavior are in [`reference/`](./reference/). The Crunchicks brand colors in
use are orange `#c2410c`, dark wood `#3a2318`, yellow `#ffc629` and cream
`#fff4e3`; exact brand hex values are not confirmed.

## 5. Needed from the client

| Needed | Unblocks |
|---|---|
| Final approval of the menu | Release |
| Approval of the option lists and the other menu assumptions (sauces, sides, add-ons, prices) | Menu accuracy |
| Whether prices or availability differ by store | Store pricing |
| Stripe account and test keys | Payment, then turning ordering on |
| Courier service choice and who pays the fee | Delivery |
| Which discounts exist and whether they combine | Offers |
| Final [rewards values](./features/rewards/rewards-plan.md#starting-values): earning rate, reward list, expiry, limits. They are CMS settings | Turning rewards on |
| Product photography with rights; brand font | Final look |
| A domain and an email provider | Email verification, password reset, receipts, staff 2FA, production |
| CMS roles: what editors may do; whether staff are limited to their restaurants | CMS permissions |
| Whether one bag may hold items from several restaurants | Multi-store ordering |
| Approved copy for supporting and legal pages | Supporting pages |

## 6. Technical summary

| Part | Technology |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Backend | FastAPI (Python) |
| Database | Cloudflare D1, versioned migrations `0001`–`0012` |
| Hosting | Cloudflare Workers (frontend through OpenNext, API as a Python Worker) |
| CI | GitHub Actions: backend and frontend tests, lint, type check and builds |

The frontend runs on mock data by default; `NEXT_PUBLIC_DATA_SOURCE=api`
switches it to the backend. On 2026-12-29 all 303 backend tests, all 96 frontend
tests, the type check and lint passed.

Setup and workflow: [development workflow](./development-workflow.md),
[backend README](../backend/README.md), [frontend README](../frontend/README.md),
[Cloudflare deployment plan](./architecture/cloudflare-deployment-plan.md).
