# CMS: editing single restaurants, products, and prices

Status: **Done (build steps 7 and 7b).** Code: `backend/app/features/catalog_admin/`.
Tests: `backend/tests/test_catalog_admin_api.py`. Frontend: the Products,
Pricing, and Restaurants pages under `/cms` (see
[`../frontend/README.md`](../frontend/README.md)).

The forms are for day-to-day changes. CSV import
([`catalog-import.md`](./catalog-import.md)) stays for bulk work, such as the
first menu or menu-wide price changes.

## Rules

- **Admins only.** Every endpoint uses `require_role("admin")`: signed out
  returns `401`, the `editor` role returns `403`. Writes also need
  `Sec-Fetch-Site: same-origin` when the header is present (see
  [`authentication.md`](./authentication.md)).
- **Edits change the live menu.** Edits change the active published release
  in place, and customers see them at once. There are no drafts. A later CSV
  import replaces the whole menu, edits included.
- **Hide, don't delete.** A product is hidden (`status = 'hidden'`); storefront
  reads show only `active` products. A restaurant is closed (`status =
  'closed'`): it stays listed but takes no orders.
- **Orders are never changed.** Orders keep their own copies of names and
  prices.
- **Product options** (for example sauce choices) have their own endpoint,
  `PUT /products/{productId}/options` (see [Product options](#product-options)).
  The details edit keeps them unchanged, and a new variant starts with none.
- **Not sold vs. unavailable.** A restaurant that has no price for a variant
  does not sell it. The storefront still lists the product with no price
  (`fromPrice: null`), as before. `available: false` keeps the price but stops
  orders. A price cannot be removed through the form; untick *Available*
  instead, or use the import.
- **Audit.** Every write adds one `audit_events` row in the same batch. Its
  `summary_json` holds only the changed fields as `{field: {from, to}}`. For
  prices it holds the new and previous price and availability.

## Concurrency: `409 edit_conflict`

Each write sends what it was based on:

- **Menu edits** (products and prices) send `releaseId`. If an import has
  published a new release since the page loaded, the write is rejected.
- **Product and restaurant edits** also send the row's `updatedAt`. If another
  admin saved first, the write is rejected.

Each write is one D1 batch:

1. A guarded statement: the `UPDATE ... WHERE updated_at = ?` or the insert.
2. The audit insert, which runs only `WHERE changes() = 1`.
3. Every dependent statement, which runs only
   `WHERE EXISTS (SELECT 1 FROM audit_events WHERE id = ?)`.

If the guard matches no row, nothing is written. The service then finds no
audit row and returns `409 edit_conflict` ("This was changed by someone else or
replaced by an import. Reload and try again."). The batch is atomic in local and Worker-binding modes; see
the [D1 persistence README](../../foundation/backend/database/README.md).

## Endpoints

All endpoints are under `/api/v1/cms` and send `Cache-Control: no-store`.
Money is decimal text with two fraction digits (`"5.99"`). The largest price
is the import's `MAX_PRICE`.

| Endpoint | Body | Result |
|---|---|---|
| `GET /catalog` | none | `{ releaseId, categories[], products[] }`; products include hidden ones, each variant's option group titles, and `groups` (the option groups as the options editor uses them) |
| `POST /products` | `{ releaseId, productId?, name, description, categoryName, variants: [{ name, price, available }], restaurantIds? }` | `201` with the product. The ID is made from the name when missing. A new category name adds the category. Prices go to `restaurantIds`, or to every restaurant on the release when that field is missing. |
| `PUT /products/{productId}` | `{ releaseId, updatedAt, name, description, categoryName, displayOrder?, variants: [{ variantId?, name, price?, available? }] }` | The product. A variant without `variantId` is new and needs a price. New variants are sold where the product is already sold, or at every restaurant on the release if it is sold nowhere yet. Variants left out of the list are kept. |
| `PUT /products/{productId}/status` | `{ releaseId, updatedAt, status: "active" \| "hidden" }` | The product |
| `PUT /products/{productId}/options` | `{ releaseId, updatedAt, groups: [{ groupId?, title, minSelect, maxSelect, variantIds, options: [{ optionId?, name, priceAdjustment?, defaultSelected }] }] }` | The product. Replaces all of its option groups; see [Product options](#product-options). |
| `GET /restaurants` | none | `{ items[] }` with every restaurant, including `hasMenu` and `updatedAt` |
| `POST /restaurants` | restaurant fields plus `id?` and `copyMenuFrom?` | `201`. `copyMenuFrom` copies that restaurant's menu pointer and prices, using the new restaurant's pickup and delivery modes. Without it, the restaurant points at the active release and has no prices yet. |
| `GET /restaurants/{id}` | none | The restaurant |
| `PUT /restaurants/{id}` | restaurant fields plus `updatedAt` | The restaurant. It also refreshes the fulfillment modes of its menu entries, as the import does. |
| `GET /restaurants/{id}/prices` | none | `{ restaurantId, restaurantName, releaseId, items[] }`, one row per variant (`price: null` when not sold) |
| `PUT /restaurants/{id}/prices` | `{ releaseId, applyToAllRestaurants, prices: [{ variantId, price, available }] }` (1–500 rows) | The restaurant's price sheet. *Apply to all* writes the same rows to every restaurant on the release. |

Restaurant fields:

- `name`, `addressLine`, `city`, `state`, `postalCode`, `country` (default
  `US`)
- `timezone`: an IANA name, default `America/New_York`
- `latitude` and `longitude`: both or neither
- `hoursText`
- `status`: `open` or `closed`
- `pickup` and `delivery`: booleans

`hoursText` is a fallback only. Customers see hours formatted from the
ordering settings when a restaurant has them; see
[`../../restaurants/backend/README.md`](../../restaurants/backend/README.md).

## Product options

Build step 7b. Plan and design notes:
[`product-options-plan.md`](./product-options-plan.md).

Options live in `catalog_products.variants_json`, with a copy of each group in
every variant that asks it. There is no separate table.

- **Reading.** Every product response has `groups`: one entry per distinct
  group, in display order, with `variantIds` listing the variants that ask it.
  Identical copies on several variants become one entry. Copies that share an
  ID but differ (possible from a variant-specific CSV) stay separate entries.
- **Saving** replaces all of a product's groups. The array order is the
  display order. Leave `groupId` / `optionId` out (or `null`) for new items.
  Existing IDs are kept even when the title or name changes, so a saved bag
  line still matches. New IDs are made as the import makes them (group: slug
  of the title; option: `{groupId}-{slug of name}`), with `-2`, `-3` added
  when taken. `presentationHint` is `radio` when `maxSelect` is 1, otherwise
  `cards`.
- **Extra prices** (`priceAdjustment`) are the same at every restaurant. Empty
  means none; otherwise 0.01 to `MAX_PRICE`, two decimals.
- **Rules** (`422 invalid_edit` with a message naming the group):
  - `maxSelect` is at least 1, and `minSelect` is from 0 to `maxSelect`.
  - A group has 1–50 choices, and at least `minSelect` of them.
  - Preselected choices are no more than `maxSelect`.
  - Choice names are unique in a group (case ignored).
  - `variantIds` are the product's own; at least one per group.
  - A variant has at most 20 groups and no two with the same title or ID.
  - `groupId` / `optionId` must already exist on the product (or group).
- **Audit:** action `product.options_updated`, with
  `{ added: [titles], removed: [titles], changed: [titles] }`.
- **Customers:** the product picker and the order checks read the same JSON,
  so changes show at once. A bag line that names a removed choice or group is
  refused by `POST /orders/quote` and `POST /orders` (`unknown_option`,
  `unknown_group`), and the bag shows "Change or remove this item to
  continue."

The editor cannot express: picking the same choice twice, "first N free",
choices inside choices, or per-restaurant choices. See the plan, section 3.

## Errors

| Status | Code | When |
|---|---|---|
| `401` | `unauthorized` | Not signed in, or the session ended |
| `403` | `forbidden`, `cross_site_request` | Not an admin, or a cross-site write |
| `404` | `restaurant_not_found`, `product_not_found` | Unknown ID on the current menu |
| `409` | `edit_conflict` | Stale `releaseId` or `updatedAt` (see above) |
| `409` | `catalog_unavailable` | No published menu yet; import one first |
| `409` | `product_exists`, `restaurant_exists` | The ID is taken |
| `422` | `invalid_edit`, `validation_error` | Unknown or repeated variant, repeated variant name, a name without letters or numbers, a restaurant to copy from with no menu, an options rule (see [Product options](#product-options)), or invalid fields |

## Not covered

- Editing recommendations (CSV only).
- Deleting restaurants, products, variants, or categories.
- Renaming or reordering categories.
- Drafts, review, and scheduled publishing.
- Rules for the `editor` role: it stays read-only.
