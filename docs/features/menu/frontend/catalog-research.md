# Menu Catalog and Customization Research

## Status and source boundaries

Research began on 2026-12-10 using Playwright CLI and continued in the user's
already-open Chrome window via Computer Use after the user cleared the
ordering-page verification.

| Site | Result | Confidence |
|---|---|---|
| `https://crunchicks.com/` and `https://www.crunchicks.com/` via Playwright CLI | Both returned HTTP 403 and a Cloudflare “Performing security verification” page. | Observed |
| `https://crunchicks.com/` via user's open Chrome | Branded landing page loaded with About, Featured, Reviews, and Order Online links. The About copy names broad food types, but no itemized menu or modifiers were visible. | Observed in Chrome; not Playwright |
| Crunchicks Order Online provider | Opened `order.online` for 355 Child St, Rochester, NY. After the user verified the page, the catalog and product customizers loaded. Cloudflare verification reappeared during a later product-detail request, limiting further inspection. | Observed in Chrome; partial |
| `https://www.popeyes.com/` | Homepage, menu landing, full-menu section, and a product detail route loaded. | Observed |

The Crunchicks Playwright result is an access limitation, not evidence that the
site has no menu. The public landing page and ordering catalog were accessible
in the user's Chrome after verification; the Playwright CLI result remains a
separate blocked observation. Do not bypass or automate the Cloudflare
challenge. The catalog observations below are a partial snapshot, not a
complete client-approved menu export.

The client later provided six menu-board images on 2026-12-11. Their product,
combo, price, and modifier evidence is transcribed separately in
[`../backend/database/client-menu-evidence.md`](../backend/database/client-menu-evidence.md).
Those images are a distinct source from this store-scoped DoorDash catalog
sample; do not merge their prices or availability into the 355 Child St
snapshot without confirmation.

The Crunchicks About copy describes crispy bone-in chicken, saucy wings, juicy
tenders, loaded wraps, seafood, signature lemonades, funnel cake fries, and
loaded fries. Treat these as broad categories mentioned in marketing copy, not
as a complete or authoritative product list.

Popeyes is a reference for menu browsing and the *shape* of product
customization, not a source for Crunchicks product copy, prices, images, or
food. Keep those responsibilities separate.

## Crunchicks ordering catalog observed

The ordering page was for **355 Child St, Rochester, NY**, with pickup selected;
the displayed online hours were 10:30 AM–11:39 PM. The provider page identified
itself as DoorDash Commerce Platform. Prices below are the values displayed
for that store during this research; they are not confirmed as current,
universal, or approved catalog data. Items and modifiers are a verified sample,
not an exhaustive inventory.

| Category | Observed products and displayed prices |
|---|---|
| Most Ordered | Chicken Sandwich $9.25; Spicy Garlic Shawarma $11.55; 6pc Party Wings $7.70; Original and Garlic Shawarma $11.55 each; Shawarma combos $16.95; Loaded Fries $13.20; Chicken Over Rice $13.20 |
| Combos | 3pc Tender Combo $14.85; 5pc Tender Combo $18.70; 6pc Wings Combo $14.30; 12pc Wings Combo $22.00; Chicken Sandwich Combo $12.10; Loaded Fries Combo $18.70; Chicken Gyro Combo $16.50; Chicken Over Rice Combo $18.70; Shawarma combos $16.95 |
| Family Meals | 9pc Tenders Meal $31.85 (description says 3 sides and 3 garlic toasts); 12pc Tender Meal $46.15 (4 sides/toasts); 15pc Tenders Meal $52.75 (5 sides/toasts) |
| Wings | 6pc Party Wings $7.70; 12pc $14.30; 24pc $27.50. Descriptions state one, two, and four sauces respectively. |
| Tenders | 3pc $8.25; 5pc $13.20; 9pc $18.70; 12pc $32.95; 15pc $38.45; 20pc $49.45. Descriptions state sauce inclusions; the 5pc listing says 3 sauces, while 20pc says 1 sauce. Treat these as displayed copy, not a verified quantity rule. |
| Shawarma's & Bowl | Chicken Gyro $12.10; Chicken Over Rice $13.20; Garlic Shawarma $11.55; Original Shawarma $11.55; Spicy Garlic Shawarma $11.55. The section also contained a Chicken Sandwich $9.25 and Loaded Fries $13.20. |
| Sides Items | Cajun Fries, Original Fries, Onion Rings, Gyro Bread, Jalapeno Poppers, Pita Bread, Tater Tots, and Yellow Rice were seen; displayed prices were in the $1.70–$4.60 range. Some names/descriptions appeared inconsistent. |
| Desserts | Funnel Cake Fries $5.00; Large Funnel Cake Fries $8.45; Classic Cheesecake $5.50; Beignets from $6.60. |
| Drinks | Mango, Strawberry, Fresh Mint, and Premium Lemonade $4.60; Bottle Water $2.00; Coke, Diet Coke, Dr Pepper, and Sprite $4.40. |
| Limited Time Offer | 2pc Tender & Fries Box $6.15. |
| Sauces | BBQ, Blue Cheese, Buffalo, Cocktail, Honey Mustard, Hot Honey, Hot Sauce, Nashville Hot Sauce, Ranch, Boss, Ketchup, Creamy Chipotle, Garlic Sauce, Spicy Garlic Sauce, and Tartar Sauce. Most displayed at $0.80; Ketchup $0.40. |

Category navigation observed in the ordering page: Most Ordered, Combos, Family
Meals, Wings, Tenders, Shawarma's & Bowl, Sides Items, Desserts, Drinks,
Limited Time Offer, and Sauces. The About-page food list (including seafood)
is marketing copy and is not proof that seafood was present in the inspected
store catalog.

### Crunchicks product customizers observed

Product cards open a detail/customizer modal. The modal is scrollable, the
required-selection CTA stays at the bottom, and the cart remained at 0 items
through this research. No item was added, no sign-in or payment action was
taken, and no order was placed.

**Chicken Sandwich Combo ($12.10)** showed required selectors for sandwich
flavor (Classic/Spicy), one side, and one drink. Optional sections included
desserts (up to 5), sandwich customizations (up to 12), recommended sides/apps
(up to 2), beverages (up to 3), and desserts (up to 3). Sandwich choices
included add cheese (+$0.80), extra lettuce/mayo/pickle/jalapeno/onion (+$0.40),
tomato (+$0.80), plus No Lettuce, No Pickle, No Sauce, Plain, and Sauce On The
Side. The unavailable-item selector defaulted to Contact me.

**6pc Party Wings ($7.70)** required one flavor from BBQ, Boss, Buffalo, Buffalo
Wings, Honey Mustard, Hot Honey, Hot Sauce, Nashville Hot, or Ranch. An optional
Wing Sauce Options group offered Plain Wing or Sauce On The Side. Recommended
sides/apps (up to 5), beverages (up to 5), and desserts (up to 4) were
available. Recommended bundles appeared as radio-style presets, including Hot
Honey Wing + Sauce On The Side and Boss Wing + Sauce On The Side.

**12pc Party Wings ($14.30)** showed two required, separate flavor groups,
“1st 6pc Flavor” and “2nd 6pc Flavor,” each with one selection. This is direct
evidence of quantity-dependent repeated groups; it does not establish that all
wing sizes follow the same configuration. Sauce options and recommendations
were otherwise similar to the 6pc item.

**24pc Party Wings ($27.50)** showed a required “1st 6pc Flavor” group with
one selection, and the footer reported four required selections total. The
other required groups were below the inspected portion of the modal and were
not captured; do not assume their labels or options. The card description says
four sauces are included if sauce is on the side.

**3pc Tenders ($8.25)** required one sauce selection. The observed choices were
BBQ, Boss, Buffalo Sauce, Country Sweet, Creamy Chipotle, Garlic Sauce, Honey
Mustard, Hot Honey, Louisiana Hot, Nashville Hot Sauce, Ranch, Spicy Garlic
Sauce, and White Sauce. Optional recommended sides/apps included Cajun Fries,
Loaded Fries, Original Fries, Jalapeno Poppers, and Onion Rings; beverages
included Strawberry, Mango, and Fresh Mint Lemonade, Coke, and Premium
Lemonade; desserts included Funnel Cake Fries, Beignets, Large Funnel Cake
Fries, and Classic Cheesecake (up to 4). Unavailable-item policy defaulted to
Contact me. These options are observed only for 3pc Tenders, not all tender
sizes.

**Chicken Gyro ($12.10)** had a required “Select Your Toppings & Sauce” group
with Cajun Seasoning, Garlic Sauce, Jalapeno peppers, Lettuce, Pickle, Spicy
Garlic Sauce, Sumac Onion, Tomato, and White Sauce. Recommended sides/apps,
beverages, and desserts were also present; the visible beverage and dessert
choices matched other items, and desserts allowed up to 4. The unavailable-item
policy defaulted to Contact me. The “Make 1 required selection” CTA indicates
at least one required choice, but other selection limits were not established.

**Chicken Over Rice ($13.20)** opened a detail modal with the product image,
quantity decrement/increment, and “Add to cart - $13.20”; no modifier groups
were shown in the loaded modal. Its card description says grilled or fried
chicken over yellow or basmati rice with salsa, cucumber, lettuce, white sauce,
and Creamy Chipotle. This is an observed absence of visible choices in this
modal, not a claim that the recipe cannot be customized through another flow.

**3pc Tender Combo ($14.85)** showed four required selections: flavor (Classic
or Spicy), sauce, side, and drink. The sauce choices included BBQ, Boss,
Buffalo Sauce, Country Sweet, Creamy Chipotle, Garlic Sauce, Honey Mustard, Hot
Honey, Louisiana Hot, Nashville Hot Sauce, Ranch, Spicy Garlic Sauce, and White
Sauce. Side options included Cajun Fries, Garlic Texas Toast - 2pc, Gyro
bread -2pc, Jalapeno Poppers, Original Fries, Pita Bread - 2pc, Small Coleslaw,
Tater Tots, Yellow Rice, and large variants with displayed upcharges from
$1.55 to $2.70. Drink options were Bottle Water, Coke, Diet Coke, Dr. Pepper,
Fresh Mint Lemonade, Mango Lemonade, Premium Lemonade, Sprite, and Strawberry
Lemonade. An “Add Dessert for 10% OFF” group and optional recommendations
followed. The card description says the combo includes a side, garlic toast,
and a 20oz premium lemonade, but the modal still asks for four required
choices; confirm the intended defaults and bundle semantics with the client.

**9pc Tenders Meal ($31.85)** showed three required groups: “3pc Garlic Texas
Toast Mod” (3pc Garlic Texas Toast or No Garlic Toast), sauce (up to 3), and
side (up to 3). The sauce and side groups had checkbox choices; optional
“Add Dessert for 10% OFF” and recommendation groups followed. The card
description says 9pc Tenders, 3 Sides, and 3 Garlic Toasts.

**15pc Tenders Meal ($52.75)** showed a required, selected “5pcs Garlic Texas
Toast” choice, a required sauce group (select at least 1, up to 5), and a
required side group (select at least 1, up to 5). Large side options showed a
$1.55 upcharge in this meal. An “Add Dessert for 10% OFF” group and optional
recommendations followed. Its card description says 15pc Tenders, 5 Sides, and
5 Garlic Toasts. The CTA reported two remaining required selections, consistent
with the toast already selected; do not assume every meal size uses the same
defaulting behavior.

These observations support a flexible, product-specific configuration model;
they do not authorize copying provider copy/prices into production or replacing
the client's catalog with this partial snapshot. Preserve contradictory
displayed descriptions as research anomalies for client confirmation rather
than encoding them as business rules.

## Screenshots

Fresh captures from this research:

- [`popeyes-home-desktop-2026-12-10.png`](../../../../screenshots/reference/popeyes-home-desktop-2026-12-10.png)
- [`popeyes-menu-desktop-2026-12-10.png`](../../../../screenshots/reference/popeyes-menu-desktop-2026-12-10.png)
- [`popeyes-sandwiches-desktop-2026-12-10.png`](../../../../screenshots/reference/popeyes-sandwiches-desktop-2026-12-10.png)
- [`popeyes-menu-mobile-390x844-2026-12-10.png`](../../../../screenshots/reference/popeyes-menu-mobile-390x844-2026-12-10.png)
- [`popeyes-wrap-detail-mobile-390x844-2026-12-10.png`](../../../../screenshots/reference/popeyes-wrap-detail-mobile-390x844-2026-12-10.png)
- [`crunchicks-cloudflare-blocked-2026-12-10.png`](../../../../screenshots/reference/crunchicks-cloudflare-blocked-2026-12-10.png)

The previous Popeyes product-customizer screenshots and exact observed labels
remain in [`order-customization/frontend/option-groups.md`](../../order-customization/frontend/option-groups.md).

## Popeyes menu inventory observed

The menu landing page exposed these 14 category destinations:

1. Limited Time Items
2. Sandwiches
3. Build Your Own Bundle
4. Signature Chicken
5. Tenders
6. Chicken Wraps
7. Wings
8. Seafood
9. Family Style Meals
10. Sides & Sweets
11. $5 Faves
12. Drinks
13. Kids Meals
14. Sauces

On desktop the categories appeared as image-led cards; at 390px the same
destinations became a divided, full-width list. The mobile page retained the
five-tab bottom navigation.

The full-menu page exposed picker links for a broad mix of products, including
Classic, Spicy, and Honey BBQ Chicken Sandwiches; Bacon & Cheese Chicken
Sandwich; Chicken Wrap; 2/3/4/8/12/16-piece Signature Chicken; 3/5/8-piece
Tenders; 6/12/24-piece Wings; Butterfly Shrimp and shrimp/tender surf-and-turf;
8/12/16-piece Family Meals; family-style meal deals; sides such as Cajun Fries,
Red Beans & Rice, Mashed Potatoes with Cajun Gravy, Coleslaw, Mac & Cheese,
Cajun Gravy and biscuits; pies and other desserts; and fountain drinks, tea and
lemonade. Product links appeared more than once across page modules. This is a
visible sample of Popeyes' current page, not an exhaustive catalog or a
Crunchicks menu inventory.

## Product detail states

### No selected location: compact product information

Directly opening the public Classic Wrap picker route without a selected store
rendered an informational modal:

- Product title and hero image.
- Product description, an “Additional Information” section, and nutrition
  information link.
- `Start Order` and `Check Price & Availability` buttons.
- The observed wrap copy describes a hand-breaded or blackened chicken tender,
  lettuce, shredded cheese, barrel-cured pickles, a buttermilk tortilla, and
  Classic or Spicy spread.

Clicking `Start Order` navigated to
`/store-locator?callbackUrl=<encoded picker route>`. No order or payment was
submitted. The location search returned “No Nearby Locations” in this session,
and the browser recorded repeated request errors. A location-dependent price
or availability could not be revalidated.

Earlier research in
[`order-customization/frontend/README.md`](../../order-customization/frontend/README.md)
records a full customizer after selecting a store. Treat that as prior-run
evidence; it was not reachable during this session.

### Selected-location customizers: previously observed patterns

The prior full-customizer captures show that a product is not described by one
universal “toppings” list. The groups differ by product, and some depend on a
selected meal variant:

| Product family previously inspected | Observed group patterns |
|---|---|
| Honey Chicken Biscuit combo | Meal choice; Honey Yes/No; side; drink; recommended add-ons. |
| Classic Chicken Sandwich combo | Meal choice; Pickle and Mayo amount choices; Bacon and Cheese Yes/No; side; drink; recommended add-ons. |
| Bacon & Cheese Chicken Sandwich combo | Meal choice; Classic/Spicy/Honey BBQ preparation; Pickle and Mayo amount choices; side; drink; recommended add-ons. |
| Classic Wrap | Meal choice; Classic/Blackened tender preparation; Mayo/Spicy wrap flavor; Pickle, Cheese, Shredded Lettuce, Mayo and Bacon customization. Combo variants add side and drink selectors. The Large Combo showed two side-selection slots and a large-drink list. |

Observed selectable group forms include:

- One-of-many meal cards: `A La Carte`, `Regular Combo`, `Large Combo`.
- Ingredient choices with labels such as `No`, `Light`, `Regular`, `Extra`, or
  `Yes`/`No`.
- Preparation/spread choices such as `Classic`/`Spicy` and
  `Classic`/`Blackened`.
- Side and drink rails with one selection per slot, calories, and some price
  deltas.
- A recommended-add-on rail with per-item plus controls, separate from the
  required side/drink selections.
- Quantity control for the configured product.

The meal variant can alter the effective product title, price, calorie label,
and which groups are shown. For the previously inspected wrap, Regular Combo
added one side and one drink group; Large Combo changed the displayed variant
and exposed two side selectors plus a large-drink group. This requires
conditional configuration, not just a fixed list of toppings per product.

Required incomplete groups blocked the add action in the earlier full
customizer. Some item states are optional or standalone, so do not mark every
group required by default. Exact price arithmetic for all option deltas and
some category-specific configurations was not established.

The previously inspected full customizers cover sandwiches, a biscuit combo,
and a wrap. Although the public menu links to chicken pieces, tenders, wings,
seafood, family meals, individual sides, drinks, and bundles, their detailed
modifier groups were **not** verified in this research. Do not assume those
families use sandwich combo options; inspect them once an eligible store is
available.

## Implications for frontend and data

- Keep the Crunchicks product catalog as its own source of truth. Do not copy
  Popeyes names, descriptions, prices, nutrition values, imagery, or brand text
  into Crunchicks catalog records.
- Model a product configurator as data-driven groups and options, with
  selection limits, requiredness, display order, optional price/nutrition
  attributes, and conditional visibility/variant behavior.
- Keep “recommended add-ons” distinct from required modifier groups while
  allowing their selected quantities to be attached to a configured item.
- Treat UI layout (`cards`, radio controls, horizontal rail) as presentation
  metadata; it is not itself a menu business rule.
- Use restaurant/location context for price and availability where the future
  catalog requires it. The live reference showed a location prerequisite, but
  no production API contract was established.
- Record the final item list and group configuration from Crunchicks only after
  its site is accessible or the client supplies an authoritative menu export
  and item-option evidence.

The proposed persistence boundaries and unresolved database decisions are in
[`../backend/database/catalog-domain-model.md`](../backend/database/catalog-domain-model.md).

## Local implementation context (not client evidence)

The local mock menu currently defines 14 categories and 24 sample items in
[`mockMenu.ts`](../../../../frontend/src/features/menu/data/mockMenu.ts).
Several sample names/descriptions and the four local customizer examples in
[`mockCustomizations.ts`](../../../../frontend/src/features/menu/data/mockCustomizations.ts)
are Popeyes-derived or placeholder content. These files are implementation
fixtures, not proof of Crunchicks' menu. Replace/reconcile that catalog only
after verifying the client's actual menu.

The frontend already has typed `ModifierGroup`, `ModifierOption`, and
`ProductVariant` concepts in
[`customization.types.ts`](../../../../frontend/src/features/menu/types/customization.types.ts).
The future database should preserve the meaningful configuration concepts
without treating the current mock types as a finalized persistence schema.

## Unresolved questions

- What is the complete, current Crunchicks product/category list, including
  seasonal items and meal bundles?
- Which products have size, protein/preparation, topping, sauce, side, drink,
  quantity, or bundle choices, and what are each group's minimum/maximum
  selections?
- Which choices change the base variant, price, calories, or downstream groups?
- Are prices, availability, and nutrition different by restaurant or
  fulfillment mode?
- What should be the source of truth: the public Crunchicks site, a client
  catalog export, or an operations system?
- Can the client provide access or screenshots/export of each configurable
  item? No access-control bypass was attempted.
