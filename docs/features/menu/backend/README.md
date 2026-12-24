# Menu and Product Customization Backend

## Status

Phase 1 read implementation exists. Public restaurant-menu and product-detail
endpoints are implemented with feature-owned repository ports, Cloudflare D1
repositories,
application services, Pydantic contracts, and a validated demo seed importer.
The client identifies Crunchicks as the catalog source, but the live site
returned a Cloudflare 403. The client also provided menu-board images on
2026-12-11. Their item and price transcription is documented in
[`database/client-menu-evidence.md`](./database/client-menu-evidence.md), with
a structured review draft in
[`database/client-menu-seed-draft.json`](./database/client-menu-seed-draft.json).
The draft is executable by the D1 Phase 1 seed for demo purposes, but it
is still **not** an approved production catalog. Do not treat it, local
fixtures, or Popeyes research as production data.

## Implemented API

### `GET /api/v1/restaurants/{restaurant_id}/menu`

Returns the restaurant's active, published catalog release. Shape:

```json
{
  "restaurantId": "7th-ave",
  "releaseId": "phase1-demo-v1",
  "version": 1,
  "currency": "USD",
  "categories": [
    {
      "id": "combo-meals",
      "name": "Combo Meals",
      "displayOrder": 1,
      "parentId": null
    }
  ],
  "sections": [
    {
      "category": { "id": "combo-meals", "name": "Combo Meals", "displayOrder": 1, "parentId": null },
      "items": [
        {
          "id": "loaded-fries",
          "name": "Loaded Fries",
          "description": "Cajun fries with protein, vegetables, jalapeño, melted cheese, and two dipping sauces.",
          "mediaRefs": [],
          "categoryIds": ["combo-meals"],
          "displayOrder": 6,
          "status": "active",
          "fromPrice": { "amount": "10.89", "currency": "USD" },
          "variantCount": 2,
          "available": true
        }
      ]
    }
  ]
}
```

- Money uses exact decimal strings plus `currency`, never binary floats.
- `fromPrice` is the lowest price among available store variants; it is `null`
  when no variant is available.
- A restaurant with no active catalog returns `200` with `releaseId: null`,
  `version: null`, and empty `categories`/`sections`.
- An unknown restaurant returns `404 restaurant_not_found`.

### `GET /api/v1/restaurants/{restaurant_id}/menu/products/{product_id}`

Returns a product summary plus its active variants. Each variant contains the
store-specific `price`, `available`, `fulfillmentModes`, modifier groups, and
recommendation references. A missing product returns
`404 menu_product_not_found`.

Example modifier group:

```json
{
  "id": "protein",
  "slotKey": "protein",
  "title": "Protein",
  "presentationHint": "radio",
  "required": true,
  "minSelect": 1,
  "maxSelect": 1,
  "displayOrder": 0,
  "options": [
    {
      "id": "lamb",
      "name": "Lamb",
      "priceAdjustment": { "amount": "3.00", "currency": "USD" },
      "defaultSelected": false,
      "minQuantity": 1,
      "maxQuantity": 1,
      "displayOrder": 1
    }
  ]
}
```

`required` is derived from `minSelect > 0`. `presentationHint` defaults to
`cards` when the stored value is absent.

### `POST /api/v1/restaurants/{restaurant_id}/menu/products/{product_id}/configuration-check`

Checks a customer configuration against the restaurant's published catalog
without pricing or reserving it. Phase 4 cart writes are expected to reuse the
same rules server-side.

Request:

```json
{
  "variantId": "loaded-fries-combo",
  "fulfillmentMode": "pickup",
  "selections": [
    { "groupId": "protein", "optionId": "grilled-chicken", "quantity": 1 }
  ]
}
```

`fulfillmentMode` is optional (`pickup` or `delivery`); `quantity` defaults to
1 (allowed 1–99); at most 100 selections. Response `200`:

```json
{
  "restaurantId": "astoria",
  "releaseId": "phase1-demo-v1",
  "productId": "loaded-fries",
  "variantId": "loaded-fries-combo",
  "valid": false,
  "issues": [
    { "code": "too_few_selections", "message": "Choose at least 2 for 'Dipping Sauce'.", "groupId": "dipping-sauce", "optionId": null }
  ]
}
```

Issue codes: `variant_not_found` (returned alone), `variant_unavailable`,
`fulfillment_mode_unavailable`, `unknown_group`, `unknown_option`,
`duplicate_option`, `option_quantity_out_of_range`, `too_few_selections`, and
`too_many_selections`. Unknown restaurant or product returns `404`; a
malformed body returns `422 validation_error`.

## Persistence mapping

D1 tables are defined in `backend/migrations/0001_phase1_catalog.sql`; schema
rules are in the [D1 persistence doc](../../foundation/backend/database/README.md).

- `restaurant_catalogs.restaurant_id` is the restaurant ID;
  `active_release_id` selects the release.
- `catalog_releases` supplies category metadata (`categories_json`) and
  release version/status. Only `status = 'published'` releases are served.
- `catalog_products` (key `(release_id, product_id)`) supplies product fields
  and `variants_json`: variants, modifier groups, options, and
  recommendations. Variants do not contain store prices.
- `restaurant_menu_entries` (key `(restaurant_id, release_id, variant_id)`)
  supplies the store price (`price_amount` exact decimal text plus
  `currency`), availability, fulfillment modes, and effective dates. Because
  the key uses `variant_id`, variant IDs must be unique within a release; the
  seed prefixes them with the product ID (for example `loaded-fries-combo`).
- `availability.available === false` makes the variant unavailable. Missing
  entries are also unavailable. Effective-date windows are evaluated in the
  service.
- Provider-neutral records live in `backend/app/features/menu/models.py`;
  `D1MenuRepository` owns the SQL and row mapping.

## Phase 1 demo seed

From `backend/`:

```powershell
python -m scripts.d1.seed_phase1 --dry-run
python -m scripts.d1.seed_phase1                                   # configured D1 (local by default)
python -m scripts.d1.seed_phase1 --emit-sql build/phase1-seed.sql  # for wrangler --remote
```

The seed:

- Applies pending D1 migrations before writing (database mode only).
- Creates/updates three demo stores and upserts restaurant catalog pointers.
- Replaces the isolated `phase1-demo-v1` release products and the demo stores'
  menu entries for that release, so reruns do not accumulate stale rows.
- Produces 40 priced products and 225 store menu entries; uses the draft's 14
  signature sauces to fill documented sauce groups that lack explicit options.
- Prefers designed-board price evidence where the draft retains a conflict:
  Loaded Fries combo `$10.89` (not `$16.89`) and Fish Sandwich only `$8.89`
  (not `$9.89`). The evidence document still records both observations; the
  choice is demo input, not an approved production price.
- Skips `fountain-drink` because the draft has no price or variant price for it.
- Preserves draft uncertainties such as the `Tender Only` whole-wing label and
  the `Cajun Buttfly Shrimp` source spelling in the evidence documentation.
- Adds signature-sauce options to documented sauce groups that lack explicit
  options (Loaded Fries and Classic Nuggets).

## Responsibilities

- Serve published categories, products, product variants, modifier groups,
  modifier options, nutrition details, and recommendations.
- Resolve restaurant-specific price and availability where the approved
  business rules require it.
- Validate a product configuration against the active variant and selection
  constraints.
- Let authorized CMS workflows manage catalog data and publishing.

## Operations to contract

- Read the published menu for a restaurant/fulfillment context.
- Read an individual product and its available configuration.
- Resolve or validate the selected variant and modifier combination.
- Return current authoritative price and availability for the selected store.

Keep exact paths, payloads, and response schemas in the versioned API contract.
The conceptual persistence model is in
[`database/catalog-domain-model.md`](./database/catalog-domain-model.md).

## Rules

- Treat the backend catalog as authoritative; the browser may display a quote
  but must not set the final price or availability.
- Product option groups are data-driven and product-specific. Support
  required/optional groups, selection limits, conditional groups, variant
  changes, repeated slots, and quantity-aware choices only where verified by
  the Crunchicks catalog.
- Do not import Popeyes names, descriptions, prices, imagery, or modifier copy
  as Crunchicks data.
- Validate catalog writes and publish changes atomically; do not expose draft
  CMS data through public menu reads.
- Keep nutrition and allergen data source/version and completeness explicit.

## Dependencies and unresolved decisions

- Obtain an authoritative Crunchicks menu and per-item options/price/nutrition
  export or authorized site access; reconcile it with the client-image
  transcription and its unresolved price/label conflicts.
- Confirm restaurant-scoped catalog differences, sales windows, inventory, and
  fulfillment-specific availability.
- Confirm price adjustment arithmetic, defaults, group cardinality, and
  whether bundles are products, variants, or composed orders.
- Confirm publishing, scheduled menu changes, image storage, and catalog
  history rules.

See the cross-site evidence boundary in
[`../frontend/catalog-research.md`](../frontend/catalog-research.md).

## Known limitations

- No CMS write API, publishing workflow, scheduled release changes, media
  upload, or authorization exists. The read API publishes only releases marked
  `published`.
- Product customization is only as complete as the draft. Only Loaded Fries,
  Shawarma, Classic Rice Platter, Crunchicks Rice Platter, and Classic Nuggets
  contain documented modifier groups. Other products may have an empty
  `modifierGroups` list until research is completed.
- Configuration checks are structural only (see `configuration-check`).
  Price arithmetic, bundle/combo rules, conditional groups, repeated slots,
  and quantity-aware pricing are not implemented. Counting a group's
  selections as the sum of option quantities is an interpretation; it equals
  the number of chosen options for all seeded data (every option allows
  quantity 1 only) and needs confirmation before quantity-based options exist.
- Store-specific catalog differences are supported by the data model but not
  demonstrated by the seed; all three demo stores use the same release and
  prices.
- `currency` is `USD` by demo convention. The source images show `$` but do not
  confirm ISO currency, tax treatment, or effective dates.
- Menu-level promotions, category art, product art, nutrition, and allergens
  are not served. The frontend continues to use mock promotion/art data until
  those contracts are approved.
- `mediaRefs` lists the uploaded photo of a product or category; see
  [CMS photos](../../cms/backend/photos.md).
- Product/variant media ownership and licensing remain unresolved; `mediaRefs`
  are empty in the demo seed.
- API money is a string. The existing frontend TypeScript mock types use
  numbers and single-product customizer shapes; frontend adaptation is a
  separate Phase 1 integration step.
- The product detail endpoint returns a variants array. A default-variant
  selection policy and cart/order pricing contract are not implemented.

## Tests

`backend/tests/test_menu_api.py` covers menu grouping, available-price
selection, empty menus, unknown restaurant/product errors, modifier and money
serialization, and database-unavailable mapping with fake repositories.
`backend/tests/test_seed_phase1.py` covers seed counts, designed-price
preference, key uniqueness, sauce-group filling, decimal money, real local D1
writes, idempotent reruns, rollback on failure, and emitted SQL.
`backend/tests/test_phase1_d1_api.py` exercises the menu, product, and
configuration-check endpoints end to end against a migrated and seeded local
D1 file.

## Research reminder

The next step after this backend round is to have the research agent complete
product customization evidence and reconcile the remaining menu/price/label
ambiguities before the frontend consumes these endpoints.
