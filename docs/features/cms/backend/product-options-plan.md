# Product options editor: implementation plan (step 7b)

Status: **built** (2026-12-20). The plan below was followed; the API contract
is in [`catalog-editing.md`](./catalog-editing.md#product-options). Differences
from the first draft: the request also sends `releaseId` (like every step 7
write), and the product field is named `groups`.

This plan adds an options editor to a product's page in the CMS. Admins will
be able to set a product's option groups, such as "Choose a Protein" or "Spice
level", and the choices in each group.

Related documents:

- Scope and open points:
  [`README.md` → Product options](./README.md#product-options-step-7b)
- What the options should be (research, not client-approved):
  [`crunchicks-options-research.md`](../../menu/backend/database/crunchicks-options-research.md)
- The single-item editing rules this builds on:
  [`catalog-editing.md`](./catalog-editing.md)
- The CSV options file: [`catalog-import.md`](./catalog-import.md)

## 1. Summary

| Question | Answer |
|---|---|
| What does the admin get? | An **Options** section on `/cms/products/[productId]`: add, edit, reorder, and remove groups and their choices, then save once. |
| Is there a schema change? | **No.** Options already live in `catalog_products.variants_json`. The importer writes them there, the menu API reads them, and the order API checks them. |
| Who can use it? | Admins only, like the rest of step 7. |
| When do changes go live? | Immediately. The editor changes the live menu, as step 7 does. |
| What stops two saves overwriting each other? | The product's `updatedAt`, as in step 7. A stale save returns `409 edit_conflict`. |
| Does the customer side change? | No code change. The product picker already shows groups from the API, and the API already checks the selections. |
| Does CSV import change? | No. A later import still replaces the whole menu, options included. |
| What is still missing? | The real option lists. The editor makes them easy to enter once the client answers the questions in the [research doc, section 6](../../menu/backend/database/crunchicks-options-research.md#6-questions-for-the-client). |

## 2. Where options are stored today

### Tables (unchanged)

Only the catalog tables are involved. This is a subset of the applied ER
diagram in
[`database-schema-draft.md`](../../../architecture/database-schema-draft.md).

```mermaid
erDiagram
    catalog_releases ||--o{ catalog_products : contains
    catalog_products ||--o{ restaurant_menu_entries : "priced per variant"
    restaurants ||--o{ restaurant_menu_entries : sells
    restaurants ||--o| restaurant_catalogs : "points to active release"
    catalog_releases ||--o{ restaurant_catalogs : "selected by"
    staff_users ||..o{ audit_events : "actor_id, no FK"

    catalog_releases {
        TEXT id PK
        TEXT status "published = live"
        TEXT categories_json
    }
    catalog_products {
        TEXT release_id PK, FK
        TEXT product_id PK
        TEXT name
        TEXT status "active or hidden"
        TEXT variants_json "variants, option groups, options"
        TEXT updated_at "edit guard"
    }
    restaurant_menu_entries {
        TEXT restaurant_id PK, FK
        TEXT release_id PK
        TEXT product_id PK
        TEXT variant_id PK
        TEXT price_json "base price per restaurant"
        TEXT availability_json
    }
    audit_events {
        TEXT id PK
        TEXT action "new: product.options_updated"
        TEXT resource_id "product ID"
        TEXT details_json "groups added, removed, changed"
    }
```

Option prices are **not** per restaurant. An extra price such as "Lamb +3.00"
is the same at every restaurant. Only the variant's base price is per
restaurant (`restaurant_menu_entries`).

### Inside `variants_json` (logical model)

`variants_json` is a JSON array. The diagram shows its nesting as if it were
tables. These are not real tables, and this plan does not create them.

```mermaid
erDiagram
    PRODUCT ||--|{ VARIANT : "has (Regular, Combo, 6 Pc...)"
    VARIANT ||--o{ OPTION_GROUP : "asks"
    OPTION_GROUP ||--|{ OPTION : "offers"

    VARIANT {
        string variantId "productId-slug, unique in release"
        string name
        string status
    }
    OPTION_GROUP {
        string groupId "slug of title, unique per variant"
        string slotKey "same as groupId"
        string title "the question shown to customers"
        int minSelect "0 = optional"
        int maxSelect "at least 1"
        string presentationHint "radio if max is 1, else cards"
        int displayOrder
    }
    OPTION {
        string optionId "groupId-slug, unique in group"
        string name
        object priceAdjustment "optional: amount, USD, per_unit"
        bool defaultSelected "preselected"
        int minQuantity "always 1"
        int maxQuantity "always 1"
        int displayOrder
    }
```

A group that applies to **all variants** is stored as a copy inside each
variant. Example: the Shawarma's "Choose a Protein" group is written into both
the regular and the Combo variant.

Example, one variant of `shawarma-classic-or-spicy` (shortened):

```json
{
  "variantId": "shawarma-classic-or-spicy-combo",
  "name": "Combo",
  "modifierGroups": [
    {
      "groupId": "choose-a-protein",
      "slotKey": "choose-a-protein",
      "title": "Choose a Protein",
      "presentationHint": "radio",
      "minSelect": 1,
      "maxSelect": 1,
      "displayOrder": 0,
      "options": [
        { "optionId": "choose-a-protein-grilled-chicken", "name": "Grilled Chicken",
          "displayOrder": 0, "defaultSelected": false, "minQuantity": 1, "maxQuantity": 1 },
        { "optionId": "choose-a-protein-lamb", "name": "Lamb", "displayOrder": 3,
          "defaultSelected": false, "minQuantity": 1, "maxQuantity": 1,
          "priceAdjustment": { "amount": "3.00", "currency": "USD", "type": "per_unit" } }
      ]
    }
  ]
}
```

### Why there is no new table

| Option | For | Against | Choice |
|---|---|---|---|
| **Keep options in `variants_json`** | The import, menu API, order checks, and customer picker already use it. No migration, no remote D1 change. Edits reuse the step 7 product guard. | A group shared by many products is copied into each one. | **Chosen** |
| New tables (`option_groups`, `options`, `product_option_groups`) | Shared groups can be edited once. | Needs migration 0006, a rewrite of the import, menu reads, and order checks, and a data move. It is worth doing only if the client confirms many identical shared lists. | Not now. Revisit after the client answers question 19 (shared groups). |

Shared lists are covered by a **Copy groups from another product** button
(section 5), which needs no schema change.

## 3. How the research fits the model

Every pattern found in the
[research doc](../../menu/backend/database/crunchicks-options-research.md),
and whether the current model can hold it:

| Pattern (example from research) | Fits today? | How |
|---|---|---|
| Pick exactly one (Shawarma "Choose a Protein") | Yes | `min 1`, `max 1`; shows as radio buttons |
| Extra price on a choice (Lamb +3.00, Beef +3.00) | Yes | `priceAdjustment` on the option |
| Optional add-ons (Cheese +1.00, Lettuce +1.00) | Yes | `min 0`, `max 2` |
| Pick N different (Loaded Fries "any two dipping sauces") | Yes | `min 2`, `max 2` |
| Group only on some variants (combo side and drink) | Yes | Group stored only in the Combo variants |
| Several slots of one kind (12 pc party wings: "1st 6 pc flavor", "2nd 6 pc flavor") | Yes | Two groups with the same choices |
| Spice level (user-reported) | Yes | One group, for example `min 1`, `max 1`, with a preselected level |
| Ingredient levels such as No / Light / Regular / Extra (Popeyes pattern) | Yes, verbose | One group per ingredient |
| Preselected choice | Yes | `defaultSelected` |
| **Same choice more than once** (family meal "3 sauces" as 2 Ranch + 1 BBQ) | **No** | Needs per-option quantity. The API supports `maxQuantity`, but the customer picker does not. Out of scope; ask the client first. |
| **First N free, then a charge** (extra sauces) | **No** | Out of scope. A separate paid "Extra sauce" group can be used instead. |
| **Choice inside a choice** (pick a side, then its size) | **No** | Out of scope. Use separate choices such as "Large Cajun Fries +1.50". |
| **Choice sold out at one restaurant** | **No** | Options are not per restaurant. Out of scope; remove the choice or hide the product. |

## 4. Backend

### Endpoint

One new route in `backend/app/features/catalog_admin/router.py`:

`PUT /api/v1/cms/products/{productId}/options`: admin only,
`Cache-Control: no-store`, same-origin writes only (as in step 7).

The request **replaces all of the product's groups**. One form, one save, one
audit row. The order in the arrays is the display order.

```json
{
  "releaseId": "rel_…",
  "updatedAt": "2026-12-20T10:15:00.000Z",
  "groups": [
    {
      "groupId": "choose-a-protein",
      "title": "Choose a Protein",
      "minSelect": 1,
      "maxSelect": 1,
      "variantIds": ["shawarma-classic-or-spicy-regular", "shawarma-classic-or-spicy-combo"],
      "options": [
        { "optionId": "choose-a-protein-grilled-chicken", "name": "Grilled Chicken",
          "priceAdjustment": null, "defaultSelected": false },
        { "optionId": null, "name": "Lamb", "priceAdjustment": "3.00", "defaultSelected": false }
      ]
    }
  ]
}
```

- `groupId` / `optionId`: `null` for new items. An existing ID keeps the item
  the same item, so renaming "Lamb" to "Lamb Shawarma" does not break a saved
  bag that already contains it.
- `variantIds`: which variants ask this question. The form ticks all of them by
  default.
- The response is the updated product in the same shape as the other
  `/cms/products` responses, with the new `groups` field (below).

### Reading groups for the form

`GET /cms/catalog` and the product responses gain a `groups` list per
product, in the request shape above. (Each variant already has an
`optionGroups` field holding group titles only. It stays as it is, and the
details form keeps using it.) The server builds it from
`variants_json`:

- Copies of a group that are identical across variants (same `groupId`, same
  content) become **one** entry, listing all those variants in `variantIds`.
- Copies with the same `groupId` but different content (possible from a CSV
  with variant-specific rows) become separate entries, each with its own
  variants.

### Rules (checked on save)

| Rule | Error |
|---|---|
| `updatedAt` matches the stored product and the release is still published | `409 edit_conflict` |
| Product exists in the live release | `404` |
| Group title 1–80 characters; option name 1–80 characters | `422` |
| `maxSelect` at least 1; `minSelect` from 0 to `maxSelect` | `422` |
| A group has at least `minSelect` choices, and at most 50 | `422` |
| Preselected choices are no more than `maxSelect` | `422` |
| Extra price is empty, or 0.01–10000.00 with two decimals (same as the CSV) | `422` |
| Every `variantId` belongs to the product, and each group lists at least one | `422` |
| A variant has no two groups with the same title or ID, and at most 20 groups | `422` |
| A given `groupId` / `optionId` already exists on this product | `422` |
| No two choices in a group have the same name | `422` |

The CSV parser (`catalog_import/parser.py`, `parse_modifiers`) checks the same
group rules. These move into `catalog_import/rules.py` so the importer and the
editor use one copy, as was done for restaurants and products in step 7.

### IDs for new items

The same scheme as the importer: group ID = slug of the title; option ID =
`{groupId}-{slug of name}`. If that ID is taken, add `-2`, `-3`, and so on.
Saved IDs never change, even when the title changes.

`presentationHint` is derived on every save: `radio` when `maxSelect` is 1,
otherwise `cards`. `slotKey` equals `groupId`. `minQuantity` and
`maxQuantity` stay 1.

### Write

The step 7 product update in `catalog_admin/repository.py` (`update_product`)
already does this. The service:

1. Loads the product and checks `updatedAt`.
2. Builds the new `variants_json`, changing only each variant's
   `modifierGroups`. Everything else in the variant is kept.
3. Writes with one guarded `UPDATE catalog_products ... WHERE updated_at = ?`
   plus one audit row in the same batch. If the update changes no row, no
   audit row is written and the API returns `409 edit_conflict`.

Audit row: action `product.options_updated`, resource `product` /
`{productId}`, details:

```json
{ "added": ["Spice Level"], "removed": [], "changed": ["Choose a Protein"] }
```

Group titles only, so the row stays small. The full before and after are not
kept.

### Files

| File | Change |
|---|---|
| `catalog_import/rules.py` | Shared group rules and ID helpers moved here from `parser.py` |
| `catalog_import/parser.py` | `parse_modifiers` uses the shared rules (behavior unchanged) |
| `catalog_admin/schemas.py` | `OptionGroupInput`, `OptionInput`, `ProductOptionsRequest`; `groups` on the product response |
| `catalog_admin/service.py` | `set_product_options`: validate, assign IDs, rebuild `variants_json`, audit details |
| `catalog_admin/router.py` | The `PUT` route |
| `catalog_admin/repository.py` | None expected (reuses `update_product`) |
| `tests/test_catalog_admin_api.py` | New tests (section 8) |

## 5. Frontend

### Where it appears

`/cms/products/[productId]`, below the existing details form. The server
component `CmsEditProduct` (`CmsProducts.tsx`) already loads the catalog, and the new
`ProductOptionsEditor.tsx` client component saves with `apiRequest`. This is
the same pattern as `ProductForm.tsx` and `PriceEditor.tsx`.

### Layout

```text
Options                                        [Copy groups from… ▾]

┌ Choose a Protein ───────────────────────────── [↑] [↓] [Remove] ┐
│ Title  [Choose a Protein        ]                               │
│ Customers must pick  min [1]  max [1]   → "Required · choose 1" │
│ Applies to  [x] Regular  [x] Combo                              │
│                                                                 │
│  Choice              Extra price   Preselected                  │
│  [Grilled Chicken ]  [        ]    [ ]        [↑][↓][×]         │
│  [Lamb            ]  [ 3.00   ]    [ ]        [↑][↓][×]         │
│  [+ Add choice]                                                 │
└─────────────────────────────────────────────────────────────────┘
[+ Add group]

                                                   [Save options]
```

- The line after min/max previews the wording customers will see, using the
  same helper text as the product picker (`menuApiMappers.ts`,
  `groupHelperText`).
- **Copy groups from…** lists the other products. Picking one adds copies of
  its groups to the form, with new IDs and all variants ticked. Nothing is
  saved until **Save options**. This is how a shared list, such as the
  five-protein group on Shawarma, Classic Rice Platter, and Loaded Fries, is
  reused without a shared table.
- Errors use the existing `cmsErrorText` helper: 409 shows "Someone else
  changed this. Reload.", and 422 shows the field messages.
- After a successful save the page refreshes, so the details form gets the new
  `updatedAt` too.

### Files

| File | Change |
|---|---|
| `src/features/cms/types/catalogAdmin.types.ts` | `OptionGroup`, `OptionChoice`, `ProductOptionsRequest`; `groups` on the product |
| `src/features/cms/services/catalogAdminService.ts` | `saveProductOptions(productId, request)` |
| `src/features/cms/components/ProductOptionsEditor.tsx` | New client component |
| `src/features/cms/components/CmsProducts.tsx` | `CmsEditProduct` renders the editor below `ProductForm` |

The customer storefront does not change.

## 6. Data flow

### Big picture

```mermaid
flowchart LR
    subgraph Admin["Admin browser"]
        Editor["ProductOptionsEditor"]
    end
    subgraph Customer["Customer browser"]
        Picker["Product picker"]
        Bag["Bag (localStorage)"]
    end
    subgraph Next["Next.js"]
        Page["/cms/products/[id] server page"]
        Proxy["/api/v1 proxy"]
    end
    subgraph API["FastAPI"]
        CA["catalog_admin<br/>PUT /cms/products/{id}/options"]
        Menu["menu<br/>GET menu and product,<br/>configuration check"]
        Orders["orders<br/>POST /orders/quote, POST /orders"]
        Import["catalog_import<br/>CSV options file"]
    end
    subgraph D1["Cloudflare D1"]
        CP[("catalog_products.variants_json")]
        AE[("audit_events")]
        OR[("orders.items_json<br/>option names copied")]
    end

    Page -- "GET /cms/catalog" --> CA
    Editor -- "save" --> Proxy --> CA
    CA -- "guarded UPDATE + audit, one batch" --> CP
    CA --> AE
    Import -- "replaces the whole menu" --> CP
    Picker -- "read groups" --> Proxy --> Menu --> CP
    Picker --> Bag
    Bag -- "re-check on open" --> Orders
    Orders -- "check selections" --> CP
    Orders -- "order placed" --> OR
```

### Admin saves options

```mermaid
sequenceDiagram
    actor Admin
    participant Page as Product page (Next server)
    participant Form as ProductOptionsEditor
    participant API as FastAPI catalog_admin
    participant DB as D1

    Admin->>Page: open /cms/products/shawarma-classic-or-spicy
    Page->>API: GET /cms/catalog (staff cookie)
    API->>DB: read live release + product
    API-->>Page: product with groups, updatedAt
    Page-->>Form: render groups
    Admin->>Form: add "Spice Level", set Lamb to 3.00
    Form->>API: PUT /cms/products/{id}/options {updatedAt, groups}
    API->>API: admin? same origin? rules pass?
    alt rules fail
        API-->>Form: 422 with field messages
    else rules pass
        API->>DB: batch: UPDATE catalog_products WHERE updated_at = old<br/>+ INSERT audit_events if the update changed a row
        alt someone saved first, or an import replaced the menu
            DB-->>API: 0 rows changed, no audit row
            API-->>Form: 409 edit_conflict
        else saved
            API-->>Form: 200 product with new updatedAt
            Form->>Page: refresh
        end
    end
```

### Customer orders after the change

```mermaid
sequenceDiagram
    actor Customer
    participant Picker as Product picker
    participant Bag as Bag (browser)
    participant API as FastAPI menu / orders
    participant DB as D1

    Customer->>Picker: open Shawarma
    Picker->>API: GET product detail (restaurant)
    API->>DB: variants_json + price per restaurant
    API-->>Picker: groups with min/max, choices, extra prices
    Customer->>Picker: pick Lamb, Spicy
    Picker->>Bag: save line (variantId, groupId/optionId pairs)
    Customer->>Bag: open bag
    Bag->>API: POST /orders/quote
    API->>DB: re-read groups
    alt a choice was removed or rules changed
        API-->>Bag: line issue, "Change or remove this item to continue."
    else still valid
        API-->>Bag: prices from the server (base + extras)
        Customer->>API: POST /orders
        API->>DB: order with option names copied into items_json
    end
```

Past orders are not affected by later edits, because each order keeps its own
copy of the option names and prices.

## 7. Build order

Each stage ends in a working state.

| # | Stage | Done when |
|---|---|---|
| 1 | **Shared rules.** Move the group rules and ID helpers into `rules.py`; the parser uses them. | All existing import tests still pass, with no behavior change. |
| 2 | **Read shape.** `groups` on the CMS product responses, merged across variants. | API test: an imported product shows its groups with the right `variantIds`. |
| 3 | **Save endpoint.** Validation, ID assignment, guarded write, audit row. | The new backend tests pass (section 8). |
| 4 | **Editor UI.** Types, service, `ProductOptionsEditor`, product page. | Lint, type check, and build pass in mock and API modes. |
| 5 | **Copy from product.** The "Copy groups from…" control. | Copying the protein group from Shawarma to Loaded Fries and saving works. |
| 6 | **Browser check.** Playwright against a throwaway local database (section 8). | All steps pass. |
| 7 | **Docs.** `catalog-editing.md` (endpoint, errors, audit action), `README.md` step 7b → Done, the CMS frontend README, `implementation-plan.md`, `CLAUDE.md` status line. | Docs match the code. |

Entering the real option lists is **not** a build stage. It happens in the
editor, or by CSV, once the client answers the research questions.

## 8. Testing

### Backend (`tests/test_catalog_admin_api.py`)

- Signed out → 401; editor role → 403; cross-site → 403.
- Add a group to one variant only; the menu API shows it only on that variant.
- Add an extra price; `POST /orders/quote` with that choice adds it to the
  line price.
- A required group (`min 1`) makes a quote without a choice fail with
  `too_few_selections`.
- Rename an option; a quote using the old `optionId` still passes.
- Remove an option; a quote using it fails with `unknown_option`.
- Stale `updatedAt` → 409; a save after a CSV import replaced the menu → 409.
  In both cases no audit row is written.
- Each rule in the section 4 table → 422 with a clear message.
- Saving unchanged groups gives back the same `variants_json` (round trip).
- The audit row lists the added, removed, and changed group titles.

### Browser (Playwright, throwaway local database)

1. Sign in as admin and open a product.
2. Add a required "Spice Level" group (Mild, Medium, Hot; Medium preselected).
3. Add "Lamb +3.00" to the protein group, then save.
4. On the storefront, open the product: the new group shows, Medium is
   preselected, and Lamb shows +$3.00.
5. Add Lamb to the bag: the line price includes the 3.00.
6. In the CMS, remove Lamb and save. Reopen the bag: the line shows "Change or
   remove this item to continue."
7. Save from two tabs: the second save shows the conflict message.

## 9. Decisions

Recommended defaults. Change any of them before building starts.

| # | Decision | Recommendation |
|---|---|---|
| 1 | Shared groups | Copy per product, with the "Copy groups from…" button. No new tables now. |
| 2 | Save granularity | Replace all of a product's groups in one save (one form, one audit row), not one endpoint per group or choice. |
| 3 | Option IDs | Keep existing IDs on rename, so saved bags stay valid. New IDs from slugs, as the import creates them. |
| 4 | Extra prices | The same at every restaurant (as today). Per-restaurant option prices are out of scope. |
| 5 | Demo data | Do not load the draft CSV from the research doc into the demo seed automatically. It is not client-approved. Admins can type in the observed rows with the editor when wanted. |
| 6 | Limits | At most 20 groups per variant and 50 choices per group. The quote request already caps selections at 100 per line. |

## 10. Not in this step

- Picking the same choice more than once (per-option quantity in the picker).
- "First N free, then a charge" pricing.
- Choices inside choices (nested groups).
- A choice sold out at one restaurant only.
- A shared option group library (new tables; see section 2).
- Recommendations ("Recommended for you" add-ons): stored next to groups but
  not edited here.
- The real Crunchicks option lists. These are client data; see the
  [research doc, section 6](../../menu/backend/database/crunchicks-options-research.md#6-questions-for-the-client).
