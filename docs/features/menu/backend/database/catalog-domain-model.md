# Menu Catalog Domain Model (Research Recommendation)

## Status

This is a future-integration design recommendation, not an approved schema or
data migration. It is informed by configuration patterns seen on Popeyes and a
partial, store-scoped sample of Crunchicks' live ordering catalog, and six
client-provided menu-board images received on 2026-12-11. The catalog and
selected customizers were inspected in the user's Chrome after verification
for 355 Child St, Rochester, NY. The client images add a broader menu/price
draft but contain unresolved price and copy conflicts and lack location and
effective-date metadata. The complete authoritative catalog, current prices,
and all modifier rules remain unconfirmed; do not load a production catalog
until those details are reconciled. See
[`client-menu-evidence.md`](./client-menu-evidence.md) and its
[draft seed data](./client-menu-seed-draft.json).

See
[`../../frontend/catalog-research.md`](../../frontend/catalog-research.md)
for the evidence and limitations.

## Design goals

1. Store Crunchicks products and choices without hard-coding Popeyes content.
2. Support different group sets and choice rules for different products.
3. Support variants that change the effective product, price, nutrition label,
   or visible modifier groups.
4. Represent required and optional selections, one-or-many selection limits,
   repeated slots, option quantities, and recommended add-ons.
5. Keep restaurant-specific price and availability separate from reusable
   product identity.
6. Preserve the final configured choice and price on a future cart line so
   later catalog edits do not rewrite what was selected.
7. Keep payment, order placement, fulfillment and authentication out of this
   catalog scope.

## Suggested entities and relationships

These are conceptual domain boundaries, not a provider-neutral schema.
Cloudflare D1 is the provider; the Phase 1 catalog tables are applied (see the
[D1 persistence README](../../../foundation/backend/database/README.md)), and
the platform database draft contains the wider candidate schema. Keep
provider-specific JSON-column, foreign-key, and query assumptions inside the
adapter. See the
[database implementation plan](../../../../architecture/database-implementation-plan.md)
for repository boundaries and provider selection.

### Catalog identity and document boundaries

| Concept | Responsibility |
|---|---|
| Category | Category identity, display name, order, active state, and optional parent category. Category summaries may be embedded in a catalog release. |
| Product | Stable sellable concept: name, description, media reference, active state, display order, and bounded category ID list. |
| Product variant | Optional sellable form/size/meal tier with its own SKU-like identity, display name, price basis, nutrition, and active state. Embed bounded variants in the product/release document when they are read and published together. |

Do not encode “Combo” or “Large” as assumptions that apply to every item.
Represent them only where the verified Crunchicks catalog sells them as
variants or choices. Avoid a category join table unless a demonstrated
query or independent lifecycle requires it.

### Modifier configuration

| Concept | Responsibility |
|---|---|
| Modifier group | Heading, helper text, selection mode, `min_select`, `max_select`, requiredness, display order, and presentation hint. |
| Modifier option | Choice label, description, active state, optional image/nutrition, and optional price adjustment. |
| Variant modifier configuration | Embedded ordered groups and options with defaults, availability, quantity limits, stable slot keys, and repeated instances such as first and second flavor. |
| Conditional modifier rule | Optional typed show/hide/require rule driven by a selected variant or option. Add only the condition operators required by the verified catalog. |
| Product recommendation | Optional recommended product/variant reference and order; it is not implicitly a required modifier group. |

Keep selection constraints separate from presentation. For example, a single
choice might render as image cards, radio rows, or a horizontal rail, while
the persisted rule is “select exactly one.” A group should support at least:

- `min_select` and `max_select` (including zero-min optional groups).
- Whether an option may be selected with quantity greater than one, and its
  quantity bounds where relevant.
- A product/variant assignment and stable slot identity for repeated groups.
- Explicit option price adjustments with defined semantics (fixed add-on,
  per-unit delta, or replacement variant price); do not infer price arithmetic
  from UI display text.
- Optional nutritional values and units, not only an assumed calorie value.

For conditional variants, selecting a variant may expose or remove additional
groups and may change the displayed title, price, or nutrition. Prefer explicit
variant records and explicit embedded group configuration or narrowly scoped
references over one-off component logic or an opaque unvalidated JSON blob.

### Store-specific values

If verified Crunchicks rules require prices or availability to vary by
restaurant, add store-scoped documents (for example `restaurant_menu_entries`)
with price, currency, active/available state, and effective dates as needed.
Keep product identity and reusable modifiers independent from that
store-specific data. Do not add a location model solely because Popeyes uses
location selection; confirm Crunchicks behavior first.

### Future cart configuration snapshot

When cart persistence is designed, a configured line should reference the
product/variant and store context but also preserve a snapshot of the resolved
display name, selected option labels/quantities, applied adjustments, and
unit/line totals at the time the line is created. This supports stable bag
display if the menu changes later. The exact cart schema and price calculation
remain separate decisions; this document does not authorize checkout or
payment implementation.

## Data integrity and validation

- Enforce uniqueness using provider-supported constraints where required.
  Validate references and category/product, option/group, and variant
  relationships in the owning service when the selected store does not enforce
  them.
- Validate that each configured selection obeys the attached group's
  selection limits and quantity rules.
- Validate that selected options belong to groups available on the selected
  product/variant and that conditional rules are satisfied.
- Treat the server-calculated configured price as authoritative once a backend
  exists; do not trust a client-submitted total.
- Keep historical cart/order snapshots immutable by catalog edits; archival
  and retention policy needs a separate requirement.

These are design requirements only. No API payload, price formula, inventory
policy, restaurant model, cart persistence, or order workflow is yet approved.

## Evidence-to-model mapping

The prior Popeyes customizer evidence demonstrates why the model needs:

- Product-specific groups: ingredient/topping choices were not identical
  across a biscuit, sandwich and wrap.
- Different selection modes and bounds: one-of-many meal cards, ingredient
  choices, one side/drink per slot, and optional recommended add-ons.
- Conditional variant behavior: Regular and Large Wrap Combos changed title,
  price/calorie labels and downstream groups.
- Repeated group slots: the Large Wrap Combo showed two side selectors.
- Store context as a potential pricing/availability dimension: a full
  customizer previously required a selected Popeyes location.

These examples demonstrate flexibility needs only; they do not establish
Crunchicks requirements.

The live Crunchicks sample directly reinforces those modeling needs: 3pc Tenders
has a required single sauce group with its own choice list; a 6pc Party Wings
item has one required flavor group and optional sauce handling; 12pc Party
Wings has separate required “1st 6pc Flavor” and “2nd 6pc Flavor” groups; and
the Chicken Sandwich Combo has required flavor, side, and drink groups plus
optional item customizations and recommendations. Recommendation groups and
required groups should remain distinguishable. Displayed sauce-count copy for
tender sizes was inconsistent, so it must not be encoded as a selection rule
without client confirmation. Prices were shown for one Rochester store and do
not yet establish whether prices or availability vary by restaurant or
fulfillment mode. Additional observed examples include Chicken Gyro's required
toppings-and-sauce group, a Chicken Over Rice modal with no visible modifiers,
and a 3pc Tender Combo with four required groups (flavor, sauce, side, drink)
plus optional add-ons. Family Meals add group limits that vary with pack size:
the 9pc meal displayed sauce and side groups up to 3, while the 15pc meal
displayed required sauce and side groups with a minimum of 1 and maximum of 5;
the 15pc toast choice was preselected. These indicate per-product/variant
selection limits and defaults must be represented explicitly. The combo card's
included-items description does not fully align with its required selectors;
resolve that before encoding defaults or bundle price semantics. 24pc Party
Wings also reported four required selections with a visible required “1st 6pc
Flavor” group, but the other groups were not captured; model
quantity-dependent groups without assuming a fixed set of labels. Full
observations are in
[`../../frontend/catalog-research.md`](../../frontend/catalog-research.md).

The client-provided menu boards add draft entries for 12 combo products,
family/kids' meals, sides, beverages, desserts, smoothies, milkshakes, and
signature sauces. Their visible combo-inclusion banner, product descriptions,
and protein choices are evidence for CMS fields to review, not finalized
modifier rules. The two conflicting prices and the “Tender Only” label under
Classic Whole Wing are recorded without resolution in
[`client-menu-evidence.md`](./client-menu-evidence.md).

## Explicitly not authoritative

- `frontend/src/features/menu/data/mockMenu.ts` is local fixture data, not a
  client-approved Crunchicks catalog.
- `frontend/src/features/menu/data/mockCustomizations.ts` contains
  Popeyes-derived mock item content and four examples; it is not a normalized
  database specification.
- `client-menu-seed-draft.json` is transcribed from user-provided client
  imagery, but is still unreviewed and non-executable; it is not an approved
  production seed.
- Popeyes categories, product IDs, prices, images, copy, nutrition values,
  availability, and option labels must not be copied as Crunchicks data.

## Questions required before schema implementation

1. Can the client provide an authoritative item/category export or allow the
   reference site to be inspected?
2. Are products assigned to one category or may merchandising place them in
   multiple categories?
3. Which Crunchicks items have variants, modifiers, meal bundles, repeated
   selections, or per-option quantities?
4. How are option price adjustments calculated and displayed?
5. Are price, inventory, and availability restaurant- or fulfillment-specific?
6. What nutrition/allergen fields are authoritative and required?
7. Should recommended add-ons be reusable products, separately priced
   modifiers, or both?

Resolve these against authoritative Crunchicks evidence before implementing
tables, indexes, or migrations beyond the Phase 1 demo schema.
