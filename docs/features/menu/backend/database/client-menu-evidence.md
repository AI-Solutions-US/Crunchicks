# Client-Provided Menu Evidence and Draft Seed

## Status and source

On 2026-12-11, the project owner provided six menu-board images identified as
client menu material. This document and
[`client-menu-seed-draft.json`](./client-menu-seed-draft.json) transcribe the
visible item names, descriptions, choices, and prices to support menu/CMS
planning.

**Approval:** the owner confirmed the menu prices on 2026-12-23. Later changes are
made in the CMS, so the live menu is the current price list, not this document.
Questions about sauces, sides, and drinks are still open; see
[`crunchicks-options-research.md`](./crunchicks-options-research.md). The rest of
this document describes the evidence as it was received, before that approval.

This is the strongest client-specific menu evidence currently in the
repository, but it is **not an approved production catalog or production seed**.
The Phase 1 demo seed at `backend/scripts/d1/seed_phase1.py` can build
an isolated demo release from it, but that does not approve the data for
production. The images do not identify a store, effective date, tax treatment,
currency code, or approval/version. Two prices conflict across image versions,
one wing item has a likely copy error, and several category labels are layout
placeholders. Preserve those unknowns; do not silently select a price, repair
copy, or publish this draft.

For the demo importer, prices with a designed-board observation
(`client-image-4`, `client-image-5`, or `client-image-6`) are preferred over
low-resolution observations. That is why the demo release uses Loaded Fries
combo `$10.89` and Fish Sandwich only `$8.89`. The conflicting observations
remain recorded in this document and in the draft JSON; the choice is a demo
input, not a client-approved price.

The six attachments were not copied into the repository. The evidence IDs used
by the JSON file refer to these attachments in the order received:

| Evidence ID | Visible content |
|---|---|
| `client-image-1` | Low-resolution layout sheet: family meals, kids meals, sides, beverages, desserts, sauces; red image placeholders. |
| `client-image-2` | Low-resolution combo sheet, items #7–#12. |
| `client-image-3` | Low-resolution combo sheet, items #1–#6. |
| `client-image-4` | Designed family meals/sides/beverages/desserts/sauces board. |
| `client-image-5` | Designed combo board, items #7–#12. |
| `client-image-6` | Designed combo board, items #1–#6. |

**Pictures:** on 2026-12-26 the owner asked for the food pictures of these boards
to be used on the site; see
[`tools/food-art/README.md`](../../../../../tools/food-art/README.md). Brand
names and logos of drinks are visible in some of them.

Image placeholders are not catalog media assets. Asset
ownership, licensing, source files, and upload permission remain to be
confirmed before CMS media records are created.

The import-ready menu built from these boards, with the prices chosen and the
assumptions made, is in [`backend/catalog/`](../../../../../backend/catalog/README.md).

## Transcription conventions

- Amounts are stored as decimal strings in the JSON draft to avoid binary
  floating-point. `$` is visible in the source; ISO currency is unconfirmed.
- Price observations are evidence, not a resolved price. Where the images
  disagree, both values are retained and no authoritative value is selected.
- “Combo includes” is recorded as visible board copy, not yet as an enforced
  modifier/default rule.
- Product and category names retain the client board's visible wording where
  practical. Likely typos are called out instead of silently corrected.
- Image evidence shows a subset of a menu board, not the full current menu.
  Absence from these images does not mean a product or option is unavailable.

## Menu board content

### Combo meals

The combo-board header says combos include a small side, buttermilk biscuit, and
drink; rice platters use half flat bread instead of the biscuit. The product
copy also describes item-specific contents. Confirm what is included by default
and whether each included item is fixed, selectable, or replaceable before
building CMS modifier groups.

| # | Product | Visible description / choices | Visible variant prices |
|---|---|---|---|
| 1 | Classic Tender | Breaded tenders; choice of dipping sauce on the side. | 3 pc combo $9.89; tender only $3.89. 5 pc combo $11.89; tender only $5.89. |
| 2 | Classic Whole Wing | Breaded whole wings; choice of dipping sauce on the side. Source labels the solo options “Tender Only,” despite the product being whole wings. | 3 pc combo $9.89; source label “Tender Only” $3.89. 5 pc combo $11.89; “Tender Only” $5.89. Confirm the solo label and serving count. |
| 3 | Classic Party Wing | Breaded jumbo party wings; dipping sauce on the side. | 6 pc combo $11.89; wings only $5.89. 12 pc combo $17.89; wing only $11.89. 24 wings only $23.89; no 24 pc combo price is shown. |
| 4 | Shawarma (Classic or Spicy) | Protein, fries, pickle, roasted onion, garlic or spicy garlic sauce, pomegranate molasses sauce, and white/creamy chipotle sauce on the side. Add cheese or lettuce for $1 more. Protein choices: grilled chicken, crispy chicken, falafel, lamb (+$3), beef (+$3). | Combo $16.89; shawarma only $10.89. |
| 5 | Classic Rice Platter | Premium rice, protein, mixed salad (lettuce, tomato, onion, cucumber), feta, chickpeas, and half gyro bread. Protein choices: grilled chicken, crispy chicken, falafel, lamb (+$3), beef (+$3). | Combo $16.89; platter only $10.89. |
| 6 | Crunchicks Rice Platter | Premium rice, mixed salad, feta, red beans with gravy, half flat bread, and white/creamy chipotle sauce on the side. Protein choices shown: 3 pc crispy tenders, 3 pc whole wings, 3 party wings, 6 falafel. | Combo $16.89; platter only $10.89. |
| 7 | Loaded Fries | Cajun fries, protein, lettuce, pickle, tomato, roasted onion, whole jalapeño, melted cheese, and any two dipping sauces. Protein choices: grilled chicken, crispy chicken, falafel, lamb (+$3), beef (+$3). | Loaded fries only $10.89. Combo price conflicts: $16.89 on `client-image-2`, $10.89 on `client-image-5`. |
| 8 | Classic Nuggets | Crispy classic nuggets with choice of sauce. | 6 pc combo $9.89; nuggets only $4.39. 10 pc combo $11.89; nuggets only $6.39. |
| 9 | Crispy Chicken Sandwich | 4.5-inch toasted buttered bun, crispy chicken fillet, classic mayo or creamy chipotle spicy sauce, lettuce, and pickle. | Combo $11.89; sandwich only $5.89. |
| 10 | Cajun Butterfly Shrimp | 8 crispy Cajun jumbo butterfly shrimp; cocktail sauce on the side. The source heading spells “Buttfly”; confirm the client-approved display name. | Combo $11.89; shrimp only $7.89. |
| 11 | Haddock Fish | Combo description says two 8 oz crispy fish pieces with tartar sauce. | Combo $17.89; 8 oz fish only $12.89. |
| 12 | Fish Sandwich | 4.5-inch toasted buttered bun, crispy fish fillet, tartar or creamy chipotle spicy sauce, lettuce, and pickle. | Combo $14.89. Sandwich-only price conflicts: $9.89 on `client-image-2`, $8.89 on `client-image-5`. |

The “choose any one protein” wording is visible for shawarma, Classic Rice
Platter, and Loaded Fries. The Crunchicks Rice Platter lists a separate set of
protein/portion choices. Do not copy one product's choices to another.

Per-product option-group evidence, repeated groups, a draft options CSV, and
client questions are in [`crunchicks-options-research.md`](./crunchicks-options-research.md).

### Family meals

The board says “Whole wings or Tenders.” A separate picture label is shown for
tender meals and wing meals, but the menu does not clearly say whether each
price applies to either protein.

| Portion | Meal price | Meal inclusions | Chicken-only price |
|---|---:|---|---:|
| 8 pc | $22.99 | 1 large side, 3 biscuits, 3 sauces | $9.99 |
| 12 pc | $35.99 | 2 large sides, 4 biscuits, 4 sauces | $13.99 |
| 16 pc | $49.99 | 3 large sides, 5 biscuits, 5 sauces | $17.99 |

Confirm whether “chicken only” is a separate sellable variant, whether each
portion is available as tenders and wings, and whether the listed sides,
biscuits, and sauces are fixed or configurable.

### Kids' meals

The heading says each kids' meal includes a small side and small drink or apple
juice.

| Product | Price |
|---|---:|
| 2 Tender Meal | $7.99 |
| 4 Nuggets Meal | $7.99 |
| 2 Wings Meal | $7.99 |

The visible inclusion line suggests side/drink choices, but exact choice lists,
defaults, and substitutions are not shown.

### Sides

| Item | Size / quantity | Price |
|---|---|---:|
| Cajun Fries | Small / Large | $4.49 / $7.99 |
| Plain Fries | Small / Large | $4.49 / $7.99 |
| Cheesy Fries | Small / Large | $6.99 / $9.99 (`client-image-1` shows Small $5.89) |
| Beans and Rice | Small / Large | $4.99 / $8.99 |
| Mash Potato | Small / Large | $4.99 / $8.99 |
| Classic Rice | Small / Large | $4.49 / $7.99 |
| Flat Bread | 2 pc / 4 pc | $2.99 / $5.99 |
| Pita Bread | 2 pc / 4 pc | $2.99 / $5.99 |
| Falafel | 6 pc / 12 pc | $5.99 / $10.99 |

### Beverages, smoothies, and shakes

The beverage section shows “Can Drink $3.99 & Bottle water $1.99” and lists
Coke, Diet Coke, Sprite, Dr Pepper, Fanta Strawberry, Fanta Orange, and bottled
water. The $3.99 label appears to apply to the can-drink group; verify size,
packaging, and per-choice price before loading each drink as a separately
priced item. A “Fountain Drink” graphic label appears without a distinct price
or option list.

| Group | Visible choices | Price |
|---|---|---:|
| Can drink | Coke, Diet Coke, Sprite, Dr Pepper, Fanta Strawberry, Fanta Orange | $3.99 group label |
| Bottled water | Bottle water | $1.99 |
| Fresh & Fruity Smoothies | Mango Smoothie, Strawberry Smoothie, Orange Smoothie | $5.99 each |
| Sweet & Creamy Shake it Up! | Vanilla, Chocolate, Strawberry, Cookies & Cream milkshakes | $5.99 each |

### Desserts

| Product | Size / quantity | Price |
|---|---|---:|
| Classic Cheese Cake | Each | $4.99 |
| Funnel Cake Fries | Small | $4.99 |
| Dubai Chocolate Strawberry Cup | Small (8 oz) / Large (16 oz) | $7.99 / $15.99 |
| Beignets | 3 pc / 6 pc | $5.99 / $11.49 |

### Signature sauces

Visible names: Spicy Garlic, Louisiana Hot, Buffalo, Creamy Chipotle, Boss,
Hot Honey, BBQ, Garlic Sauce, Garlic Parmesan, Country Sweet, Honey Mustard,
White Sauce, Cocktail, and Tartar Sauce. The board does not show individual
sauce prices, portion sizes, or which menu items include each sauce.

## Draft seed data and D1 mapping

The accompanying JSON is a normalized transcription for review and import
tooling. It is **not** a SQL migration and is never applied at application
startup. The demo seed `backend/scripts/d1/seed_phase1.py` transforms it
explicitly; see the
[D1 persistence README](../../../foundation/backend/database/README.md#phase-1-demo-seed).

When approved and a seed/import workflow is designed:

- Map categories to `categories_json` in a draft `catalog_releases` row.
- Map products, variants, and verified modifier groups to
  `catalog_products`.
- Map approved restaurant-specific prices/availability to
  `restaurant_menu_entries`; do not attach an unscoped image price to every
  restaurant.
- Store reviewed decimal strings as exact two-digit decimal text
  (`price_amount`) with a confirmed currency code. Do not calculate
  combo/option prices from descriptions.
- Create stable IDs, release/scope IDs, restaurant IDs, timestamps, status,
  and required schema fields only as part of an approved import process.
- Keep original source evidence and conflicting observations available for
  review; never store the unresolved candidate as an active published price.

The applied D1 catalog tables and constraints are in
[`backend/migrations/0001_phase1_catalog.sql`](../../../../../backend/migrations/0001_phase1_catalog.sql);
the conceptual domain boundary and unresolved schema decisions are in
[`catalog-domain-model.md`](./catalog-domain-model.md).

## Questions to resolve before the first active seed

1. Are these six boards the current approved menu? What are their version,
   effective date, store scope, and currency?
2. Which value is correct for the Loaded Fries combo ($16.89 or $10.89)?
3. Which value is correct for Fish Sandwich only ($9.89 or $8.89)?
4. For Classic Whole Wing solo portions, should “Tender Only” read “Wing(s)
   Only,” and do the 3 pc / 5 pc counts refer to whole wings?
5. Does every combo actually include a small side, biscuit/flatbread, and
   drink? Which item-level inclusions or descriptions override that banner?
6. Are family meals available with either wings or tenders at each portion,
   and what does “chicken only” include?
7. Which sides/drinks are selectable in kids' meals and combo meals? What are
   the defaults, size rules, upcharges, and substitution rules?
8. Does $3.99 apply to each named can drink? What is the Fountain Drink
   category and its price/size?
9. Are protein/add-on prices (+$1 cheese/lettuce and +$3 lamb/beef) per item,
   per portion, or included in the displayed base price?
10. Which images are licensed, and can their original assets be provided for
    CMS upload?
11. Are menu prices tax-exclusive, and do they vary by restaurant, fulfillment
    mode, or ordering channel?

Until resolved, agents may use the draft to design CMS form fields and review
the catalog shape, but must not publish these values or represent them as the
current live menu.
