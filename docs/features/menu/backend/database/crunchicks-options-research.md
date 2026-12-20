# Crunchicks Product Options (Modifiers) Research

Research date: 2026-12-20. Scope: document which option groups each product in
the seed draft has, or should have, so the list can become an options CSV and a
set of questions for the client.

This is research for the planned admin options editor (build step 7b). It does
not change code, seed data, migrations, or other documents. All findings carry
an evidence label. Nothing here is client-approved.

## How to read this document

- **observed:** seen directly in a named source, with the source and date.
- **inferred:** reasoned from wording in a source; the wording is quoted.
- **user-reported:** told to the project but not seen in a source.
- **unknown:** not found. The places checked are named.

Source abbreviations used in the tables:

| Abbreviation | Source |
|---|---|
| `IMG-6` | Client menu image `docs/reference/client-provided-images/menu/third.png`, designed combo board items #1–#6 (`client-image-6` in `client-menu-evidence.md`), received 2026-12-11. |
| `IMG-5` | Client menu image `docs/reference/client-provided-images/menu/second.png`, designed combo board items #7–#12 (`client-image-5`), received 2026-12-11. |
| `IMG-4` | Client menu image `docs/reference/client-provided-images/menu/first.png`, designed family meals / kids / sides / beverages / desserts / sauces board (`client-image-4`), received 2026-12-11. |
| `EVID` | `docs/features/menu/backend/database/client-menu-evidence.md`, transcribed 2026-12-11. |
| `SEED` | `docs/features/menu/backend/database/client-menu-seed-draft.json`, received 2026-12-11. |
| `CR-355` | Secondary listing: DoorDash Commerce Platform (`https://order.online/store/35427845`), CRUNCHICKS, 355 Child St, Rochester, NY. Observed 2026-12-10 in the user's Chrome and recorded in `docs/features/menu/frontend/catalog-research.md`. Direct Playwright attempt on 2026-12-20 returned HTTP 403 Cloudflare. |
| `UR` | User-reported note in `docs/features/cms/backend/README.md` (read 2026-12-20): "Spice levels and similar choices on the current Crunchicks site are user-reported." No further detail is given. |
| `BLOCKED` | Live Playwright attempt on 2026-12-20; see "Sources checked". |

## 1. Sources checked

| Source | URL or file | Date | Result |
|---|---|---|---|
| Client menu images (designed boards) | `docs/reference/client-provided-images/menu/first.png`, `second.png`, `third.png` (`client-image-4/5/6` in the evidence doc) | Received 2026-12-11; viewed 2026-12-20 | Worked. Option-related wording extracted. |
| Client menu transcription | `docs/features/menu/backend/database/client-menu-evidence.md` | 2026-12-11; read 2026-12-20 | Worked. |
| Draft seed catalog | `docs/features/menu/backend/database/client-menu-seed-draft.json` | 2026-12-11; read 2026-12-20 | Worked. 41 products listed. |
| Crunchicks website | `https://crunchicks.com/` | 2026-12-10 and 2026-12-20 | Blocked. On 2026-12-20 a normal Playwright session got HTTP 403, title "Just a moment...", Cloudflare "Performing security verification" (Ray ID `a6cc8968fc5ec70f`). No bypass attempted. |
| Crunchicks website | `https://www.crunchicks.com/` | 2026-12-10 and 2026-12-20 | Blocked. On 2026-12-20 HTTP 403, same Cloudflare verification page (Ray ID `a6cc8c270bf4c70f`). No bypass attempted. |
| Crunchicks ordering page (third-party) | `https://order.online/store/35427845` (355 Child St, Rochester, NY 14611; DoorDash Commerce Platform) | Prior observation 2026-12-10; direct attempt 2026-12-20 | Prior partial customizer observation recorded in `catalog-research.md` (secondary). On 2026-12-20 direct Playwright got HTTP 403 Cloudflare (Ray ID `a6cc8d059ff1fc55`), so no new inspection. |
| Grubhub listing | `https://www.grubhub.com/restaurant/crunchicks-halal-355-child-st-rochester/12430552` | 2026-12-20 | Search result excerpt visible; direct browser visit showed "Grubhub food delivery is not available in your country". Not used for options. |
| Seamless listing | `https://www.seamless.com/menu/crunchicks-halal-355-child-st-rochester/12430552` | 2026-12-20 | Search result excerpt only; not opened. Not used for options. |
| Postmates listing | `https://postmates.com/store/crunchicks-355-child-st-apt-1/XGhrWxe5X3qk6VG3xritCA` | 2026-12-20 | Search result excerpt only; not opened. Not used for options. |
| Google Maps listing | Search result for "CRUNCHICKS (The Best Halal Fried Chicken, Crunchy Shawarma, gyro and Chicken over rice)" at 355 Child St, Rochester, NY | 2026-12-20 | Search result excerpt only; menu photos not opened. No option evidence. No personal data recorded. |
| Crunchicks search-result excerpts | `https://crunchicks.com/` and the listings above surfaced in web search | 2026-12-20 | Indirect excerpts of public pages, not live page views. Descriptions only; no modifier picker. Treated as unverified and secondary. |
| Popeyes | `https://www.popeyes.com/` via prior research in `docs/features/order-customization/frontend/option-groups.md` and `docs/features/menu/frontend/catalog-research.md` | Prior research 2026-12-10; read 2026-12-20 | Worked previously. Used only for interaction patterns, never for Crunchicks options. Not re-inspected. |
| User-reported spice levels | `docs/features/cms/backend/README.md`, "Product options (planned, step 7b)" open points | Read 2026-12-20 | User-reported: the current Crunchicks site has "spice levels and similar choices". No product list, levels, or prices given. |
| Options CSV format | `docs/features/cms/backend/catalog-import.md` | Read 2026-12-20 | Worked. Columns: `product_id`, `group`, `option`, `min`, `max`, `variant`, `price_adjustment`, `default`. |

## 2. Per-product options

All 41 products in the seed draft are listed. "None observed" means no option
group was found in the client images; it does not prove the product has no
options. Where a third-party observation exists it is labeled `CR-355` and
marked secondary.

### Combo meals

| Product ID | Product | Variant | Group title | Min | Max | Choices | Extra price per choice | Preselected | Evidence | Source / notes |
|---|---|---|---|---|---|---:|---|---|---|---|
| `classic-tender` | Classic Tender | All variants | Choose a Dipping Sauce | 1 (inferred) | 1 (inferred) | unknown | unknown | unknown | inferred | `IMG-6`: "choice of dipping sauce on the side". `CR-355` (secondary): 3pc Tenders required one sauce from 13 choices; 3pc Tender Combo required flavor (Classic/Spicy), sauce, side, drink. Not copied. |
| `classic-tender` | Classic Tender | 3 Pc Combo; 5 Pc Combo | Choose a Side / Choose a Drink (candidates) | unknown | unknown | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-6` banner: combo includes small side, buttermilk biscuit, drink. Selectability unconfirmed. |
| `classic-whole-wing` | Classic Whole Wing | All variants | Choose a Dipping Sauce | 1 (inferred) | 1 (inferred) | unknown | unknown | unknown | inferred | `IMG-6`: "choice of Dipping sauce on the side only". |
| `classic-whole-wing` | Classic Whole Wing | 3 Pc Combo; 5 Pc Combo | Choose a Side / Choose a Drink (candidates) | unknown | unknown | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-6` banner. Solo variants are labeled "Tender Only" in the source (existing conflict). |
| `classic-party-wing` | Classic Party Wing | All variants | Choose a Dipping Sauce | 1 (inferred) | 1 (inferred) | unknown | unknown | unknown | inferred | `IMG-6`: "choice of dipping sauce on the side only". |
| `classic-party-wing` | Classic Party Wing | Wings Only - 6 Pc (secondary mapping) | Choose a Flavor (secondary) | 1 | 1 | BBQ, Boss, Buffalo, Buffalo Wings, Honey Mustard, Hot Honey, Hot Sauce, Nashville Hot, Ranch | unknown | unknown | observed (secondary) | `CR-355` 6pc Party Wings: required one flavor; optional "Wing Sauce Options": Plain Wing, Sauce On The Side. Board only says "choice of dipping sauce". |
| `classic-party-wing` | Classic Party Wing | Wings Only - 12 Pc (secondary mapping) | 1st 6pc Flavor; 2nd 6pc Flavor (secondary) | 1 each | 1 each | not captured separately | unknown | unknown | observed (secondary) | `CR-355` 12pc Party Wings: two required separate flavor groups, one selection each. |
| `classic-party-wing` | Classic Party Wing | Wings Only - 24 Pc (secondary mapping) | 1st 6pc Flavor (secondary; other groups not captured) | 1 | 1 | not fully captured | unknown | unknown | observed (secondary) | `CR-355` 24pc Party Wings: footer reported four required selections; remaining groups below inspected area. Card copy says 4 sauces if sauce on the side. |
| `classic-party-wing` | Classic Party Wing | 6 Pc Combo; 12 Pc Combo | Choose a Side / Choose a Drink (candidates) | unknown | unknown | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-6` banner. Combo customizers were not inspected in `CR-355`. |
| `shawarma-classic-or-spicy` | Shawarma (Classic or Spicy) | All variants | Choose a Protein | 1 | 1 | Grilled Chicken, Crispy Chicken, Falafel, Lamb, Beef | Lamb 3.00; Beef 3.00; others none shown | unknown | observed | `IMG-6`: "Choose any one protein:"; Lamb +$3, Beef +$3. Matches `SEED` group "Protein". |
| `shawarma-classic-or-spicy` | Shawarma (Classic or Spicy) | All variants | Choose a Sauce | 1 (inferred) | 1 (inferred) | Garlic Sauce; Spicy Garlic Sauce | unknown (none shown) | unknown | inferred | `IMG-6`: "Garlic or Spicy Garlic sauce"; product name "(Classic or Spicy)". `CR-355` sells Original, Garlic, and Spicy Garlic Shawarma as separate items. Confirm whether this is a group or separate products. |
| `shawarma-classic-or-spicy` | Shawarma (Classic or Spicy) | All variants | Add Cheese or Lettuce | unknown (optional inferred; likely 0) | unknown (1 or 2) | Cheese; Lettuce | Cheese 1.00; Lettuce 1.00 | unknown | observed choices; bounds unknown | `IMG-6`: "Option available to add cheese or Lettuce for $1 more." `SEED` records selection bounds "not shown". |
| `shawarma-classic-or-spicy` | Shawarma (Classic or Spicy) | Combo | Choose a Side / Choose a Drink (candidates) | unknown | unknown | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-6` banner. Description also lists fries; confirm whether fries are the side or an extra, and whether a biscuit is included. |
| `classic-rice-platter` | Classic Rice Platter | All variants | Choose a Protein | 1 | 1 | Grilled Chicken, Crispy Chicken, Falafel, Lamb, Beef | Lamb 3.00; Beef 3.00; others none shown | unknown | observed | `IMG-6`: "Choose any one protein:"; Lamb +$3, Beef +$3. Matches `SEED`. |
| `classic-rice-platter` | Classic Rice Platter | Combo | Choose a Side / Choose a Drink (candidates) | unknown | unknown | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-6` banner: rice platters come with half flat bread instead of biscuit. Description lists half gyro bread. |
| `crunchicks-rice-platter` | Crunchicks Rice Platter | All variants | Choose a Protein | 1 | 1 | 3 Pc Crispy Tenders; 3 Pc Whole Wings; 3 Party Wings; 6 Falafel | none shown | unknown | observed | `IMG-6`: "Choose any one protein:" and the four listed choices. `SEED` names retained. Different choice list from other protein groups. |
| `crunchicks-rice-platter` | Crunchicks Rice Platter | Combo | Choose a Side / Choose a Drink (candidates) | unknown | unknown | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-6` banner: rice platters come with half flat bread instead of biscuit. Description lists half flat bread. |
| `loaded-fries` | Loaded Fries | All variants | Choose a Protein | 1 | 1 | Grilled Chicken, Crispy Chicken, Falafel, Lamb, Beef | Lamb 3.00; Beef 3.00; others none shown | unknown | observed | `IMG-5`: "Choose any one protein:"; Lamb +$3, Beef +$3. `SEED` records the same. |
| `loaded-fries` | Loaded Fries | All variants | Choose Two Dipping Sauces | 2 | 2 | unknown | unknown | unknown | observed bounds; choices unknown | `IMG-5`: "any two dipping sauce on or on the side". `SEED` group "Dipping Sauce" min 2, max 2. `CR-355` Loaded Fries copy says "choice of any one sauce on top of tenders" (conflict; secondary). |
| `loaded-fries` | Loaded Fries | Combo | Choose a Side / Choose a Drink (candidates) | unknown | unknown | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-5` banner. Combo price conflicts across source versions (existing). |
| `classic-nuggets` | Classic Nuggets | All variants | Choose a Sauce | 1 (inferred) | 1 (inferred) | unknown | unknown | unknown | inferred | `IMG-5`: "comes with choice of sauce". `SEED` group "Sauce", bounds "not shown". |
| `classic-nuggets` | Classic Nuggets | 6 Pc Combo; 10 Pc Combo | Choose a Side / Choose a Drink (candidates) | unknown | unknown | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-5` banner. |
| `crispy-chicken-sandwich` | Crispy Chicken Sandwich | All variants | Choose a Sauce | 1 (inferred) | 1 (inferred) | Classic Mayo; Creamy Chipotle Spicy Sauce | none shown | unknown | observed choices; bounds inferred | `IMG-5`: "Classic mayo or Creamy Chipotle Spicy sauce". `SEED` `configurationEvidence`. |
| `crispy-chicken-sandwich` | Crispy Chicken Sandwich | Combo | Choose a Side / Choose a Drink (candidates) | unknown | unknown | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-5` banner. `CR-355` Chicken Sandwich Combo (secondary) showed required sandwich flavor (Classic/Spicy), one side, one drink, plus optional sandwich customizations (add cheese +$0.80; extra lettuce/mayo/pickle/jalapeno/onion +$0.40; tomato +$0.80; No Lettuce, No Pickle, No Sauce, Plain, Sauce On The Side). Not on the board; do not copy. |
| `cajun-butterfly-shrimp` | Cajun Butterfly Shrimp | All variants | None observed | — | — | Cocktail sauce stated as included, not as a choice | — | — | unknown | `IMG-5`: "cocktail sauce on the side". No sauce-choice wording found. |
| `cajun-butterfly-shrimp` | Cajun Butterfly Shrimp | Combo | Choose a Side / Choose a Drink (candidates) | unknown | unknown | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-5` banner. |
| `haddock-fish` | Haddock Fish | All variants | None observed | — | — | Tartar sauce stated as included, not as a choice | — | — | unknown | `IMG-5`: "tartar sauce". No sauce-choice wording found. |
| `haddock-fish` | Haddock Fish | Combo | Choose a Side / Choose a Drink (candidates) | unknown | unknown | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-5` banner. |
| `fish-sandwich` | Fish Sandwich | All variants | Choose a Sauce | 1 (inferred) | 1 (inferred) | Tartar Sauce; Creamy Chipotle Spicy Sauce | none shown | unknown | observed choices; bounds inferred | `IMG-5`: "Tartar or Creamy Chipotle spicy sauce". `SEED` `configurationEvidence`. |
| `fish-sandwich` | Fish Sandwich | Combo | Choose a Side / Choose a Drink (candidates) | unknown | unknown | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-5` banner. |

### Family meals

| Product ID | Product | Variant | Group title | Min | Max | Choices | Extra price per choice | Preselected | Evidence | Source / notes |
|---|---|---|---|---|---|---:|---|---|---|---|
| `family-meal-8pc` | 8 Pc Family Meal | All variants (Meal; Chicken Only) | Choose a Protein | 1 (inferred) | 1 (inferred) | Whole Wings; Tenders | unknown (no price difference shown) | unknown | inferred | `IMG-4`: "Whole wings Or Tenders"; `EVID`; `SEED` `proteinChoices`. Confirm whether it applies to both variants. |
| `family-meal-8pc` | 8 Pc Family Meal | Meal | Choose a Large Side (candidate) | unknown | 1 (from "1 Lg Sides") | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-4`: "1 Lg Sides, 3 Biscuits & 3 Sauces". Whether sides are selectable is unknown. |
| `family-meal-8pc` | 8 Pc Family Meal | Meal | Choose Sauces (candidate) | unknown | 3 (from "3 Sauces") | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-4`: "3 Sauces". Whether sauces are selectable or fixed is unknown. Biscuits are listed as an inclusion, not a choice. |
| `family-meal-12pc` | 12 Pc Family Meal | All variants (Meal; Chicken Only) | Choose a Protein | 1 (inferred) | 1 (inferred) | Whole Wings; Tenders | unknown (no price difference shown) | unknown | inferred | `IMG-4`: "Whole wings Or Tenders"; `EVID`; `SEED`. |
| `family-meal-12pc` | 12 Pc Family Meal | Meal | Choose Large Sides (candidate) | unknown | 2 (from "2 Lg Sides") | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-4`: "2 Lg Sides, 4 Biscuits & 4 Sauces". |
| `family-meal-12pc` | 12 Pc Family Meal | Meal | Choose Sauces (candidate) | unknown | 4 (from "4 Sauces") | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-4`: "4 Sauces". |
| `family-meal-16pc` | 16 Pc Family Meal | All variants (Meal; Chicken Only) | Choose a Protein | 1 (inferred) | 1 (inferred) | Whole Wings; Tenders | unknown (no price difference shown) | unknown | inferred | `IMG-4`: "Whole wings Or Tenders"; `EVID`; `SEED`. |
| `family-meal-16pc` | 16 Pc Family Meal | Meal | Choose Large Sides (candidate) | unknown | 3 (from "3 Lg Sides") | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-4`: "3 Lg Sides, 5 Biscuits & 5 Sauces". |
| `family-meal-16pc` | 16 Pc Family Meal | Meal | Choose Sauces (candidate) | unknown | 5 (from "5 Sauces") | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-4`: "5 Sauces". |

`CR-355` (secondary) lists 9pc / 12pc / 15pc Tenders Meals with garlic toast
and 3 / 4 / 5 sides and toast portions, not the board's 8 / 12 / 16 pc with
biscuits. Do not map those option lists to these products.

### Kids' meals

| Product ID | Product | Variant | Group title | Min | Max | Choices | Extra price per choice | Preselected | Evidence | Source / notes |
|---|---|---|---|---|---|---:|---|---|---|---|
| `kids-2-tender-meal` | 2 Tender Meal | Single product | Choose a Side (candidate) | unknown | 1 (from "small side") | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-4`: "Include small side and Small Drink or Apple Juice". Exact side list not shown. |
| `kids-2-tender-meal` | 2 Tender Meal | Single product | Choose a Drink (candidate) | unknown | 1 (from choice wording) | unknown; Apple Juice is named as an alternative to "Small Drink" | unknown | unknown | inferred (unconfirmed) | `IMG-4`: "Small Drink or Apple Juice". Exact drink list not shown. No sauce choice shown for tenders. |
| `kids-4-nuggets-meal` | 4 Nuggets Meal | Single product | Choose a Side (candidate) | unknown | 1 (from "small side") | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-4`: "Include small side and Small Drink or Apple Juice". |
| `kids-4-nuggets-meal` | 4 Nuggets Meal | Single product | Choose a Drink (candidate) | unknown | 1 (from choice wording) | unknown; Apple Juice named | unknown | unknown | inferred (unconfirmed) | `IMG-4`: "Small Drink or Apple Juice". No sauce choice shown for nuggets. |
| `kids-2-wings-meal` | 2 Wings Meal | Single product | Choose a Side (candidate) | unknown | 1 (from "small side") | unknown | unknown | unknown | inferred (unconfirmed) | `IMG-4`: "Include small side and Small Drink or Apple Juice". |
| `kids-2-wings-meal` | 2 Wings Meal | Single product | Choose a Drink (candidate) | unknown | 1 (from choice wording) | unknown; Apple Juice named | unknown | unknown | inferred (unconfirmed) | `IMG-4`: "Small Drink or Apple Juice". No sauce choice shown for wings. |

### Sides

| Product ID | Product | Variant | Group title | Min | Max | Choices | Extra price per choice | Preselected | Evidence | Source / notes |
|---|---|---|---|---|---|---:|---|---|---|---|
| `cajun-fries` | Cajun Fries | Small; Large | None observed | — | — | — | — | — | unknown | `IMG-4` shows sizes/prices only. `CR-355` (secondary) description mentions choosing "different seasoning as freestyle fries"; no seasoning list observed, so no group created. |
| `plain-fries` | Plain Fries | Small; Large | None observed | — | — | — | — | — | unknown | `IMG-4` shows sizes/prices only. |
| `cheesy-fries` | Cheesy Fries | Small; Large | None observed | — | — | — | — | — | unknown | `IMG-4` shows sizes/prices only. |
| `beans-and-rice` | Beans and Rice | Small; Large | None observed | — | — | — | — | — | unknown | `IMG-4` shows sizes/prices only. |
| `mash-potato` | Mash Potato | Small; Large | None observed | — | — | — | — | — | unknown | `IMG-4` shows sizes/prices only. |
| `classic-rice` | Classic Rice | Small; Large | None observed | — | — | — | — | — | unknown | `IMG-4` shows sizes/prices only. |
| `flat-bread` | Flat Bread | 2 Pc; 4 Pc | None observed | — | — | — | — | — | unknown | `IMG-4` shows sizes/prices only. |
| `pita-bread` | Pita Bread | 2 Pc; 4 Pc | None observed | — | — | — | — | — | unknown | `IMG-4` shows sizes/prices only. |
| `falafel-side` | Falafel | 6 Pc; 12 Pc | None observed | — | — | — | — | — | unknown | `IMG-4` shows sizes/prices only. Confirm whether a sauce choice should exist. |

### Beverages, smoothies, and milkshakes

| Product ID | Product | Variant | Group title | Min | Max | Choices | Extra price per choice | Preselected | Evidence | Source / notes |
|---|---|---|---|---|---|---:|---|---|---|---|
| `can-drink` | Can Drink | Can | Choose a Flavor | 1 (inferred) | 1 (inferred) | Coke; Diet Coke; Sprite; Dr Pepper; Fanta Strawberry; Fanta Orange | none shown (group price 3.99; per-choice applicability unconfirmed) | unknown | observed list; group inferred | `IMG-4`: "Can Drink $3.99 & Bottle water $1.99" and the six flavors. `SEED` `choices`. |
| `bottle-water` | Bottle Water | Single product | None observed | — | — | — | — | — | unknown | `IMG-4` shows one drink and price. |
| `fountain-drink` | Fountain Drink | — | Unknown | — | — | — | — | — | unknown | `IMG-4` shows a "Fountain Drink" heading/media label only; `SEED` marks it `heading_or_media_label_only`, no price or choices. |
| `mango-smoothie` | Mango Smoothie | Single product | None observed | — | — | — | — | — | unknown | `IMG-4` shows a single 5.99 price; no size or add-on choices shown. |
| `strawberry-smoothie` | Strawberry Smoothie | Single product | None observed | — | — | — | — | — | unknown | `IMG-4` shows a single 5.99 price; no size or add-on choices shown. |
| `orange-smoothie` | Orange Smoothie | Single product | None observed | — | — | — | — | — | unknown | `IMG-4` shows a single 5.99 price; no size or add-on choices shown. |
| `vanilla-milkshake` | Vanilla Milkshake | Single product | None observed | — | — | — | — | — | unknown | `IMG-4` shows a single 5.99 price; no size or add-on choices shown. |
| `chocolate-milkshake` | Chocolate Milkshake | Single product | None observed | — | — | — | — | — | unknown | `IMG-4` shows a single 5.99 price; no size or add-on choices shown. |
| `strawberry-milkshake` | Strawberry Milkshake | Single product | None observed | — | — | — | — | — | unknown | `IMG-4` shows a single 5.99 price; no size or add-on choices shown. |
| `cookies-and-cream-milkshake` | Cookies & Cream Milkshake | Single product | None observed | — | — | — | — | — | unknown | `IMG-4` shows a single 5.99 price; no size or add-on choices shown. |

### Desserts

| Product ID | Product | Variant | Group title | Min | Max | Choices | Extra price per choice | Preselected | Evidence | Source / notes |
|---|---|---|---|---|---|---:|---|---|---|---|
| `classic-cheese-cake` | Classic Cheese Cake | Each | None observed | — | — | — | — | — | unknown | `IMG-4` shows one size and price. |
| `funnel-cake-fries` | Funnel Cake Fries | Small | None observed | — | — | — | — | — | unknown | `IMG-4` shows one size and price. `CR-355` lists small and large funnel cake fries as separate prices, which is a catalog difference, not an option group. |
| `dubai-chocolate-strawberry-cup` | Dubai Chocolate Strawberry Cup | Small - 8 Oz; Large - 16 Oz | None observed | — | — | — | — | — | unknown | `IMG-4` shows two sizes as variants; no other choices shown. |
| `beignets` | Beignets | 3 Pc; 6 Pc | None observed | — | — | — | — | — | unknown | `IMG-4` shows two portion variants; no sauce or other choices shown. Confirm whether a dipping sauce should exist. |

### Cross-product user-reported option

| Scope | Group | Details | Evidence | Source |
|---|---|---|---|---|
| Unknown product set | Spice levels | Level names, requiredness, defaults, and prices are not given. | user-reported | `UR` (CMS README open point, read 2026-12-20). Not observed on the client boards or the blocked site. |

## 3. Repeated groups

These groups appear on, or could apply to, more than one product. The current
CSV import and `variants_json` storage copy groups per product. That is the
form used in the draft CSV below.

| Group / question | Products | Same choices and prices? | Sharing recommendation |
|---|---|---|---|
| Choose a Protein (Grilled Chicken, Crispy Chicken, Falafel, Lamb +3.00, Beef +3.00; min 1, max 1) | `shawarma-classic-or-spicy`, `classic-rice-platter`, `loaded-fries` | Yes, identical on all three (`IMG-6`, `IMG-5`). | Best candidate for a shared group if the model ever supports one. Until then copy the same rows per product. |
| Choose a Protein (Crunchicks set: 3 Pc Crispy Tenders, 3 Pc Whole Wings, 3 Party Wings, 6 Falafel) | `crunchicks-rice-platter` | No. Different choices; no upcharges shown. | Keep separate; do not share with the group above. |
| Dipping sauce / sauce choice | `classic-tender`, `classic-whole-wing`, `classic-party-wing`, `classic-nuggets`, `loaded-fries` (two sauces), `crispy-chicken-sandwich` (mayo / chipotle), `fish-sandwich` (tartar / chipotle) | Not confirmed. The board never lists sauce choices for tenders, wings, or nuggets. The two sandwiches have different named pairs. | Do not assume one shared list. If the client confirms the 14 Signature Sauces are the source for dipping sauces, a shared "Choose a Sauce" list could be created later. Keep sandwich-specific pairs separate now. |
| Combo side/drink selection | All 12 combo products, Combo variants | Unconfirmed. Banner says small side, buttermilk biscuit, drink; rice platters use half flat bread instead of biscuit. Whether sides/drinks are selectable or fixed is not shown. | Candidate only; not in the draft CSV. Treat as a repeated question for all combo products. |
| Family meal protein choice (Whole Wings, Tenders) | `family-meal-8pc`, `family-meal-12pc`, `family-meal-16pc` | Yes, board section-level wording "Whole wings Or Tenders". | Same inferred group on all three; copy per product. |
| Family meal side and sauce counts | `family-meal-8pc` (1 side, 3 sauces), `family-meal-12pc` (2 sides, 4 sauces), `family-meal-16pc` (3 sides, 5 sauces) | Counts differ by portion. Choice lists unknown. | Do not merge; each product needs its own max if selectable. |
| Kids' meal side and drink inclusion | `kids-2-tender-meal`, `kids-4-nuggets-meal`, `kids-2-wings-meal` | Same wording on all three; exact choices unknown. | Same candidate group copied per product after the client confirms lists. |
| Add-ons (Cheese +1.00, Lettuce +1.00) | `shawarma-classic-or-spicy` only on the client board | Only observed on Shawarma. `CR-355` lists sandwich add-ons with different prices/choices (secondary). | Do not share into sandwiches or other products without the client's confirmation. |
| Can Drink flavors | `can-drink` only | Single product. | No sharing needed. |
| Spice levels | Unknown; user-reported for the current site | No product scope or levels known. | Leave out of the draft CSV; ask the client which products and levels. |

## 4. Draft options CSV — Draft, not client-approved

Only choices named in the client boards or inferred directly from their wording
are included. Third-party-only choices are excluded on purpose. Groups whose
choices are unknown on the board (for example Loaded Fries "any two dipping
sauces", tender/wing dipping sauces, nuggets sauce) are documented above but
have no rows here because the option names are not known.

```csv
product_id,group,option,min,max,variant,price_adjustment,default
shawarma-classic-or-spicy,Choose a Protein,Grilled Chicken,1,1,,,
shawarma-classic-or-spicy,Choose a Protein,Crispy Chicken,1,1,,,
shawarma-classic-or-spicy,Choose a Protein,Falafel,1,1,,,
shawarma-classic-or-spicy,Choose a Protein,Lamb,1,1,,3.00,
shawarma-classic-or-spicy,Choose a Protein,Beef,1,1,,3.00,
shawarma-classic-or-spicy,Choose a Sauce,Garlic Sauce,1,1,,,
shawarma-classic-or-spicy,Choose a Sauce,Spicy Garlic Sauce,1,1,,,
shawarma-classic-or-spicy,Add Cheese or Lettuce,Cheese,0,2,,1.00,
shawarma-classic-or-spicy,Add Cheese or Lettuce,Lettuce,0,2,,1.00,
classic-rice-platter,Choose a Protein,Grilled Chicken,1,1,,,
classic-rice-platter,Choose a Protein,Crispy Chicken,1,1,,,
classic-rice-platter,Choose a Protein,Falafel,1,1,,,
classic-rice-platter,Choose a Protein,Lamb,1,1,,3.00,
classic-rice-platter,Choose a Protein,Beef,1,1,,3.00,
crunchicks-rice-platter,Choose a Protein,3 Pc Crispy Tenders,1,1,,,
crunchicks-rice-platter,Choose a Protein,3 Pc Whole Wings,1,1,,,
crunchicks-rice-platter,Choose a Protein,3 Party Wings,1,1,,,
crunchicks-rice-platter,Choose a Protein,6 Falafel,1,1,,,
loaded-fries,Choose a Protein,Grilled Chicken,1,1,,,
loaded-fries,Choose a Protein,Crispy Chicken,1,1,,,
loaded-fries,Choose a Protein,Falafel,1,1,,,
loaded-fries,Choose a Protein,Lamb,1,1,,3.00,
loaded-fries,Choose a Protein,Beef,1,1,,3.00,
crispy-chicken-sandwich,Choose a Sauce,Classic Mayo,1,1,,,
crispy-chicken-sandwich,Choose a Sauce,Creamy Chipotle Spicy Sauce,1,1,,,
fish-sandwich,Choose a Sauce,Tartar Sauce,1,1,,,
fish-sandwich,Choose a Sauce,Creamy Chipotle Spicy Sauce,1,1,,,
family-meal-8pc,Choose a Protein,Whole Wings,1,1,,,
family-meal-8pc,Choose a Protein,Tenders,1,1,,,
family-meal-12pc,Choose a Protein,Whole Wings,1,1,,,
family-meal-12pc,Choose a Protein,Tenders,1,1,,,
family-meal-16pc,Choose a Protein,Whole Wings,1,1,,,
family-meal-16pc,Choose a Protein,Tenders,1,1,,,
can-drink,Choose a Flavor,Coke,1,1,Can,,
can-drink,Choose a Flavor,Diet Coke,1,1,Can,,
can-drink,Choose a Flavor,Sprite,1,1,Can,,
can-drink,Choose a Flavor,Dr Pepper,1,1,Can,,
can-drink,Choose a Flavor,Fanta Strawberry,1,1,Can,,
can-drink,Choose a Flavor,Fanta Orange,1,1,Can,,
```

Draft notes (all require client confirmation):

- `Choose a Sauce` on Shawarma is inferred from "Garlic or Spicy Garlic sauce"
  and the product name "(Classic or Spicy)". Confirm whether this is one
  required group, an optional group, or separate products.
- `Add Cheese or Lettuce` has `min 0`, `max 2` as a draft inference. The board
  says "add cheese or Lettuce for $1 more"; the seed draft says selection
  bounds are not shown. If only one can be added, set `max` to 1.
- `Choose a Protein` on family meals uses an empty `variant` so it applies to
  both `Meal` and `Chicken Only`. Confirm whether `Chicken Only` allows the
  same choice.
- `Choose a Flavor` on `can-drink` uses `variant = Can`. All six choices share
  the displayed group price of 3.99; no per-choice upcharge is shown.
- No `default` values are filled in; no source shows a preselected choice.
- The CSV has not been run through the importer. It is a review draft.

## 5. Interaction patterns from Popeyes (pattern only)

These are patterns from Popeyes observations in
`docs/features/order-customization/frontend/option-groups.md` and
`docs/features/menu/frontend/catalog-research.md`. They are never evidence of
what Crunchicks sells. Do not copy Popeyes item names, choices, or prices.

1. **Question-style group titles.** Popeyes uses headings such as "Choose Your
   Meal", "Choose Your Side", "Choose Your Drink", "Choose Your Wrap Flavor",
   "Choose Your Sandwich Preparation", and "Select Your Toppings & Sauce".
   A consistent question heading is easy for customers to scan.
2. **Customize groups with level choices.** Ingredient groups use simple
   levels such as "No / Light / Regular / Extra" (Pickle, Mayo) or
   "Yes / No" (Cheese, Bacon, Honey). Pick a single control style for these.
3. **Required groups block Add to Bag.** With missing required side/drink
   selections, Popeyes showed "Wait! You're missing items" and "Please
   complete your selections before adding to bag." The footer also indicated
   remaining required selections. This matches the project's validation goal
   for required option groups.
4. **Single-choice groups use radio controls.** One-of-many groups (meal size,
   flavor, side, drink) are radio-style. Show the selected state clearly.
5. **Multi-pick limits are visible.** Large Combos expose two side slots and a
   large-drink list; some meal groups allow up to 3 or up to 5 checkbox picks.
   When a group is multi-select, state the limit in the heading or helper text.
6. **Variant selection changes which groups appear.** Popeyes "A La Carte /
   Regular Combo / Large Combo" changes the title, price, and the set of side
   and drink groups. The Crunchicks seed already has Combo vs only variants;
   treat groups as variant-scoped rather than assuming one list per product.
7. **Included sides/drinks show upcharges and helper text inline.** Side cards
   showed deltas such as "+$0.50" and helper copy like "Make it a family side
   for $3.00"; drinks showed "Make it large for $1.50". Show any extra price
   next to the choice and keep the helper sentence short.
8. **Recommended add-ons are separate from required choices.** Popeyes has a
   "Recommended for You" rail with plus buttons, distinct from the required
   side/drink groups. Keep recommended add-ons out of required option groups.

## 6. Questions for the client

These are the decisions only the client can confirm, including conflicts
between sources. Numbers are for reference when sending.

1. **Current menu and options.** Are the six menu-board images the current
   approved menu? Do any items have option choices that are not printed on the
   boards?
2. **Spice levels (user-reported).** The project record says the current
   Crunchicks site has spice levels and similar choices. Which products have
   spice levels? What are the level names? Are they required, is one
   preselected, and does any level cost extra?
3. **Tenders, whole wings, party wings, nuggets: sauce choices.** Which sauces
   can a customer choose for "choice of dipping sauce" and "choice of sauce"?
   How many sauces are included free per portion or per piece? What is the
   price for extra sauce? Is one sauce preselected?
4. **Signature sauce list.** Are the 14 Signature Sauces shown on the board
   (Spicy Garlic, Louisiana Hot, Buffalo, Creamy Chipotle, Boss, Hot Honey,
   BBQ, Garlic Sauce, Garlic Parmesan, Country Sweet, Honey Mustard, White
   Sauce, Cocktail, Tartar Sauce) the choices for tenders, wings, nuggets, and
   loaded fries? Which, if any, cost extra? Is any sauce price per portion
   different from another?
5. **Loaded Fries sauces.** The board says "any two dipping sauce on or on
   the side". Which two sauces are allowed? Are two required? Are they from
   the Signature Sauces list? The third-party 355 Child St listing says
   "choice of any one sauce on top of tenders" and lists different recipe
   details. Which is current?
6. **Loaded Fries recipe conflict.** The board lists Cajun fries, protein
   (five protein choices including Lamb/Beef +$3.00), lettuce, pickle, tomato,
   roasted onion, whole jalapeño, melted cheese, and two dipping sauces. The
   third-party listing says freestyle fries, two chopped tenders, one sauce on
   top, pickle, shredded cheese, tomato, and jalapeño. Confirm the current
   recipe and whether the protein group should exist.
7. **Shawarma choices.** Is "Classic or Spicy" a required choice group? Is it
   the same choice as "Garlic or Spicy Garlic sauce", or separate? Are both
   sauces included, or is one chosen? Is the white / creamy chipotle sauce
   optional or fixed? Confirm the pomegranate molasses sauce inclusion.
8. **Shawarma add-ons.** Are Cheese and Lettuce each +$1.00? Can a customer
   add both (2 extra dollars), or only one? Is the group optional?
9. **Protein requirement and upcharges.** Is "Choose any one protein" required
   on Shawarma, Classic Rice Platter, Crunchicks Rice Platter, and Loaded
   Fries? Are Lamb and Beef +$3.00 on all of those items? The Crunchicks Rice
   Platter lists four different protein choices with no upcharges shown;
   confirm those four choices and that there is no upcharge. Is any protein
   preselected?
10. **Sandwiches.** Chicken Sandwich: are the choices exactly Classic Mayo and
    Creamy Chipotle Spicy Sauce? Fish Sandwich: Tartar Sauce and Creamy
    Chipotle Spicy Sauce? Are they required, can a customer choose no sauce,
    and is one preselected? Is there also a separate Classic/Spicy preparation
    choice (as seen on the third-party Chicken Sandwich Combo)? Do sandwiches
    have add/remove options (cheese, lettuce, pickle, tomato, onion, jalapeño,
    sauce on the side)?
11. **Combo inclusions.** Does every combo variant include a small side,
    buttermilk biscuit, and drink, with half flat bread instead of biscuit for
    rice platters? Are the side, biscuit/flat bread, and drink fixed or
    selectable? If selectable, which sides and drinks, what sizes, what
    upcharges, and what defaults? Does the Shawarma combo include a biscuit,
    fries, or both?
12. **Combo side and drink lists.** Which sides are selectable in combos
    (for example Cajun Fries, Plain Fries, Cheesy Fries, Beans and Rice, Mash
    Potato, Classic Rice, Flat Bread, Pita Bread, Falafel, or others) and what
    is the upcharge for a large side? Which drinks are selectable and what
    sizes? The third-party 3pc Tender Combo showed a different list including
    Garlic Texas Toast, Gyro Bread, Jalapeno Poppers, Coleslaw, Tater Tots,
    Yellow Rice, bottle water, and lemonades. Which list is current for the
    board menu?
13. **Party wings flavor/count rules.** The board only says "choice of dipping
    sauce on the side only". The third-party listing shows required flavor
    groups: one flavor for 6pc, two separate "6pc Flavor" groups for 12pc, and
    four required selections for 24pc (card copy says 4 sauces if sauce is on
    the side). Should party wings have flavor choices, how many per size, and
    are they the same as the dipping sauce list? Can wings be tossed in sauce
    or is sauce always on the side?
14. **Family meals: protein and inclusions.** Is "Whole wings or Tenders" a
    required choice at the same price? Does it apply to both Meal and Chicken
    Only? Are the 1/2/3 large sides, 3/4/5 biscuits, and 3/4/5 sauces fixed or
    selectable? If selectable, which sides and sauces, what defaults, and can
    the sauces be mixed? What does Chicken Only include?
15. **Kids' meals.** Which small sides and small drinks are selectable? Is
    apple juice a choice alongside soda? What are the defaults? Is a dipping
    sauce included with the tenders, nuggets, or wings? Are substitutions
    allowed?
16. **Can Drink and Fountain Drink.** Confirm the six Can Drink flavors (Coke,
    Diet Coke, Sprite, Dr Pepper, Fanta Strawberry, Fanta Orange) and that all
    cost 3.99 with no flavor upcharge. Are there other flavors? Is a flavor
    required? Is Fountain Drink a separate sellable product with its own
    flavors, sizes, and price?
17. **Smoothies, milkshakes, sides, and desserts.** Do any of these have size,
    flavor, topping, or sauce choices that are not shown on the board? For
    example, should side items or Falafel/Bread have a sauce choice, should
    Beignets have a dipping sauce, and are smoothies/milkshakes separate
    products or flavor choices of one product?
18. **Preselected choices.** Should any option be preselected by default on
    any product? No defaults are shown in the client images.
19. **Shared vs per-product groups.** Are the sauce lists for tenders, wings,
    and nuggets always identical? Should one shared list be maintained, or is
    it acceptable to copy the same list into each product (the current import
    behavior)?
20. **Source conflicts to resolve.** Besides the conflicts above: the board's
    Can Drink list includes Fanta Strawberry and Fanta Orange, while the
    third-party listing shows Coke, Diet Coke, Dr Pepper, and Sprite at 4.40.
    The third-party Sauces category includes Blue Cheese, Ranch, Hot Sauce,
    Nashville Hot Sauce, and Ketchup, which are not on the board, and prices
    most sauces at 0.80 (Ketchup 0.40). The third-party menu uses different
    family meal sizes/toasts and sells Original, Garlic, and Spicy Garlic
    Shawarma as separate items. Which source is current for the client's
    online menu?
21. **Option prices and tax.** Are option upcharges (for example Lamb/Beef
    +3.00, Cheese/Lettuce +1.00) per item, per portion, or included in the
    displayed base price? Are prices tax-exclusive or tax-inclusive, and do
    they vary by restaurant or ordering channel?

## 7. Open gaps and limitations

- The Crunchicks website was blocked by Cloudflare on both hostnames on
  2026-12-20 (and 2026-12-10). No site option lists were read.
- The third-party ordering page at 355 Child St was blocked on 2026-12-20.
  Observations from it come from the prior 2026-12-10 research and are
  secondary.
- No Google Maps menu photos were inspected.
- The client menu boards show option wording for some products only. Most
  sauce, side, drink, and kids' meal choice lists are gaps, not absences.
- No source shows preselected/default choices or tax treatment for options.
- The draft CSV was not imported or tested against the importer.
