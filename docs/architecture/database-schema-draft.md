# Platform Database Domain Model and D1 Schema

## Status and scope

This is the cross-phase domain model and table design for the full-stack
Crunchicks platform on Cloudflare D1 (SQLite-based), the approved provider
since 2026-12-13 (it replaced an earlier MongoDB mapping before any production
data existed). Applied tables are described as built; the remaining tables are
candidates for later build steps.

| Status | Migration | Tables |
|---|---|---|
| **Applied** | `0001_phase1_catalog.sql` | `restaurants`, `catalog_releases`, `catalog_products`, `restaurant_catalogs`, `restaurant_menu_entries` |
| **Applied** | `0002_staff_auth.sql` | `staff_users`, `staff_sessions`, `staff_login_failures`, `audit_events` |
| **Applied** | `0003_customer_accounts.sql` | `customers`, `customer_sessions`, `customer_auth_attempts` |
| **Applied** | `0004_orders.sql` | `restaurant_ordering`, `orders`, `order_events` |
| **Applied** | `0005_schema_fixes.sql` | No new tables. Triggers check money and tax rates on `orders` and `restaurant_ordering`; `audit_events` gains `subject_customer_id`, `outcome`, and three lookup indexes |
| **Applied on deploy** | `0006_catalog_photos.sql` | `catalog_photos`: one photo per product or category, keyed by `(target_type, target_id)` with a unique `photo_id`, alternative text, and `files_json`. No foreign key: IDs outlive menu releases |
| **Applied on deploy** | `0007_food_ingredients.sql` | `food_ingredients`; `food_ingredient_photos` (one `draft` and one `approved` each, deleted with the ingredient); `product_recipes` keyed by product ID; `option_ingredients` keyed by the name of a choice, with a foreign key to its ingredient. No foreign key to the catalog, so imports keep them |
| **Applied on deploy** | `0008_recipe_style.sql` | `product_recipes.style`: `stack`, `bowl`, `none`, or `NULL` for the built-in drawing. Parts in `parts_json` may have a `size`, and an `optionGroup` in place of an ingredient |
| **Applied on deploy** | `0009_shared_choices.sql` | `shared_choice_lists` (`options_json`). A question in `variants_json` names its list in `modifierGroups[].listId`; the choices are filled in when a menu is read |
| **Applied on deploy** | `0010_pictures.sql` | `ai_made` on `catalog_photos` and `food_ingredient_photos`; `media_files` (`file_key`, `piece`, `data`): image files in pieces, used while there is no R2 bucket |
| **Applied on deploy** | `0011_rewards.sql` | `reward_program`: one row of settings; `rewards`: a product and size, its points, and whether it is published. No foreign key to the catalog, so imports keep them |
| **Applied on deploy** | `0012_reward_points.sql` | `reward_accounts`: balance and last activity per customer; `reward_ledger_entries`: every change of points, append-only. Adds `orders.reward_points` and `reward_program.expiry_not_before` |
| **Candidate** (each needs an approved feature contract and its own numbered migration) | — | `payment_attempts`, `payment_provider_events`, `offers`, `offer_redemptions`, `saved_addresses` |
| **Not planned** | — | `carts` and `cart_lines` (the bag lives in the browser); a shared `users`/`roles` model (staff and customers are separate tables) |

The migration files in `backend/migrations/` are the source of truth for
columns, constraints, and indexes. The
[D1 persistence README](../features/foundation/backend/database/README.md)
summarizes them per migration; this draft does not repeat them column by
column. Where this draft and a migration differ, the migration wins, and the
difference is recorded in
[Differences from the earlier conceptual model](#differences-from-the-earlier-conceptual-model)
or [Known gaps in the applied schema](#known-gaps-in-the-applied-schema).

The draft covers the persistence boundaries needed for restaurants, the
Crunchicks catalog and customization, identity, carts, orders, payments,
tracking, offers, rewards, CMS operations, and cross-domain audit history.
Resolve the open decisions below with the project owner and authoritative
business/provider documentation before implementing each later feature.

The D1-specific table shapes and constraints below are not a provider-neutral
schema or a portability promise. DynamoDB key and index design
differs; Workers KV has different consistency and query capabilities. A future
adapter may require data-model, query, index, and migration redesign, not only
a client change. Keep services behind feature-owned repository ports. Follow the
[database implementation plan](./database-implementation-plan.md) for provider
evaluation and repository boundaries.

This cross-domain overview complements, but does not replace, feature contracts
or evidence:

- [Full-stack implementation plan](../implementation-plan.md)
- [System integration architecture](./system-integration.md)
- [Catalog research](../features/menu/frontend/catalog-research.md)
- [Catalog domain model](../features/menu/backend/database/catalog-domain-model.md)

## Modeling principles

1. The backend owns identity, authorization, catalog publication, availability,
   pricing, order acceptance, payment state, rewards, and CMS writes.
2. Design tables around actual read/write aggregates. Store bounded nested
   data that is read and updated together in a validated JSON `TEXT` column on
   the owning row; give independently managed, shared, queried, or potentially
   unbounded data its own table.
3. Avoid unbounded JSON arrays and oversized rows. Where a proposed JSON list
   needs a product limit, enforce that limit at the API/service boundary and
   revisit the boundary if the list can grow.
4. Enforce references with foreign keys and explicit `ON DELETE` behavior, and
   uniqueness with primary/unique keys. Values inside JSON columns cannot be
   foreign keys; validate them in services. Deliberate exceptions: history
   rows (`orders.restaurant_id`, `order_events.actor_id`,
   `audit_events.actor_id`) have no foreign key, so removing a restaurant or
   account never changes or deletes history.
5. Keep order-time item, option, address, and monetary snapshots so later
   catalog edits cannot rewrite order history.
6. Store monetary values as exact decimal text (two fraction digits, enforced
   by `CHECK`) with an explicit ISO currency. Map money to an exact API
   representation in feature contracts; never use binary floating-point
   (`REAL`) for authoritative totals. Store record timestamps
   (`created_at`, `updated_at`, `occurred_at` in catalog, account, and audit
   tables) as UTC ISO text. Store times that SQL compares or sorts on
   (session expiry, throttling windows, order times) as integer Unix seconds,
   as migrations 0002–0004 do.
7. Never store raw card numbers, security codes, provider secrets, or plaintext
   authentication tokens.
8. Treat observed products, prices, option labels, and limits as a partial,
   store-scoped research sample—not a complete or client-approved catalog.

## Notation

- **Embed**: nested data stored in a JSON `TEXT` column of the owning row,
  guarded by `json_valid` and a type `CHECK`; its internal shape is validated
  in application code.
- **Reference**: another row's key is stored; a foreign key enforces it where
  both sides are columns.
- **Pointer**: a reference that selects the current published catalog release.
- **ER diagrams**: the applied diagram uses real table names and shows foreign
  keys as solid lines; the planned diagram shows candidate tables only.

## Applied ER diagram (migrations 0001–0005)

Solid lines are foreign keys. Dotted lines are references the database
deliberately does not enforce: an order keeps a copy of its restaurant, and
event actors stay in history after an account is removed. Only the main
columns are shown.

```mermaid
erDiagram
    restaurants ||--o| restaurant_catalogs : "points to active release"
    catalog_releases ||--o{ restaurant_catalogs : "selected by"
    catalog_releases ||--o{ catalog_products : contains
    catalog_products ||--o{ restaurant_menu_entries : "priced per variant"
    restaurants ||--o{ restaurant_menu_entries : sells
    restaurants ||--o| restaurant_ordering : "ordering settings"

    staff_users ||--o{ staff_sessions : "signs in with"
    customers ||--o{ customer_sessions : "signs in with"

    customers |o--o{ orders : "places (NULL for guests)"
    orders ||--o{ order_events : "status history"
    restaurants ||..o{ orders : "restaurant_id plus copy, no FK"
    staff_users ||..o{ order_events : "actor_id, no FK"
    customers ||..o{ order_events : "actor_id, no FK"
    staff_users ||..o{ audit_events : "actor_id, no FK"

    restaurants {
        TEXT id PK
        TEXT name
        TEXT status
        TEXT timezone
        TEXT hours_json "CSV hours, fallback for display"
        TEXT service_modes_json
    }
    catalog_releases {
        TEXT id PK
        TEXT scope_id UK "unique with version"
        INTEGER version UK
        TEXT status "draft, published, retired"
        TEXT categories_json
    }
    catalog_products {
        TEXT release_id PK, FK
        TEXT product_id PK
        TEXT status
        TEXT category_ids_json
        TEXT variants_json "variants, modifier groups, options"
    }
    restaurant_catalogs {
        TEXT restaurant_id PK, FK
        TEXT active_release_id FK
    }
    restaurant_menu_entries {
        TEXT restaurant_id PK, FK
        TEXT release_id PK, FK
        TEXT variant_id PK
        TEXT product_id FK
        TEXT price_amount "decimal text, 2 places"
        TEXT currency
        TEXT availability_json
    }
    restaurant_ordering {
        TEXT restaurant_id PK, FK
        INTEGER accepts_orders
        TEXT tax_rate_percent
        INTEGER prep_minutes
        TEXT hours_json "ordering hours, also shown to customers"
    }
    staff_users {
        TEXT id PK
        TEXT email UK
        TEXT role "admin or editor"
        TEXT status
        TEXT password_hash
    }
    staff_sessions {
        TEXT token_hash PK "SHA-256"
        TEXT user_id FK
        INTEGER expires_at
    }
    staff_login_failures {
        TEXT throttle_key
        INTEGER failed_at
    }
    customers {
        TEXT id PK
        TEXT email UK
        TEXT email_verified_at
        TEXT status
        TEXT password_hash
    }
    customer_sessions {
        TEXT token_hash PK "SHA-256"
        TEXT customer_id FK
        INTEGER expires_at
    }
    customer_auth_attempts {
        TEXT throttle_key
        INTEGER attempted_at
    }
    orders {
        TEXT id PK "random; the guest's access key"
        TEXT idempotency_key UK
        TEXT customer_id FK "NULL for guests"
        TEXT restaurant_id "no FK"
        TEXT restaurant_json "snapshot"
        TEXT items_json "item and option snapshots"
        TEXT status
        TEXT subtotal
        TEXT tax
        TEXT total
    }
    order_events {
        TEXT id PK
        TEXT order_id FK
        TEXT status
        TEXT actor_type "customer, staff, system"
        TEXT actor_id "no FK"
    }
    audit_events {
        TEXT id PK
        TEXT occurred_at
        TEXT actor_type "staff or system"
        TEXT actor_id "no FK"
        TEXT action
        TEXT resource_type
        TEXT resource_id
        TEXT subject_customer_id "no FK"
        TEXT outcome "succeeded, failed, denied"
        TEXT summary_json
    }
```

The throttle tables (`staff_login_failures`, `customer_auth_attempts`) have no
relationships; they hold one row per attempt, keyed by a throttle key.

## Planned additions

Candidate tables for later build steps (step numbers follow the
[build order](../implementation-plan.md#build-order-from-2026-12-15)). Each
needs an approved feature contract and its own numbered migration; the shapes
are in [Proposed tables and boundaries](#proposed-tables-and-boundaries).

```mermaid
erDiagram
    orders ||--o{ payment_attempts : "paid through (step 3)"
    payment_attempts ||--o{ payment_provider_events : "verified Stripe events (step 3)"
    offers ||--o{ offer_redemptions : "redeemed as (step 5)"
    orders ||--o{ offer_redemptions : "discounted by (step 5)"
    customers ||--o{ saved_addresses : "saves (not scheduled)"
```

Courier delivery (step 4) will change `orders` (delivery address snapshot,
delivery fee, courier reference) and may add a delivery table. Neither is
designed until the courier service is chosen.

## Differences from the earlier conceptual model

The first version of this draft had one conceptual model for every domain.
Migrations 0002–0004 departed from it on purpose:

| Earlier model | Applied schema | Reason |
|---|---|---|
| One `USER` table, many-to-many with `ROLE`, with `PERMISSION` codes | Separate `staff_users` and `customers` tables. Staff have one `role` column (`admin` or `editor`); there is no roles or permissions table. | A customer session can never reach the CMS. Two staff roles cover the current CMS; step 7 confirms whether finer permissions are needed. |
| `AUTH_SESSION` | `staff_sessions` and `customer_sessions`, keyed by the SHA-256 of the token | Same separation; raw tokens are never stored. |
| `CART`, `CART_LINE` | No tables | The bag lives in the browser and holds IDs only. The backend prices it for every quote and again when the order is placed. |
| `ORDER` references `RESTAURANT` | `orders.restaurant_id` has no foreign key; `restaurant_json` keeps a copy | Removing a restaurant or importing a new menu never changes or deletes an order. |
| `ORDER.guestReference` | None. `orders.id` is random (at least 20 characters). | The order link is the guest's access to the order. |
| `ORDER_ITEM_SELECTION` with group, slot, quantity, and price adjustment | `items_json` keeps option labels only (`options: [label]`) | Option price adjustments are added into `unit_price` (`MenuService`), so the order keeps the line price but not each option's price or group. Revisit if receipts or refunds need per-option detail. |
| `ORDER_STATUS_EVENT` | `order_events`, with `actor_type` and `actor_id` | Records who changed the status as well as when. |
| Order totals: subtotal, taxes, fees, discounts | `subtotal`, `tax_rate_percent`, `tax`, `total` | Fees and discounts arrive with delivery (step 4) and offers (step 5). |
| — | `restaurant_ordering` | Admins enter tax, preparation time, ordering hours, and on/off in the CMS; the settings survive CSV imports. |
| `AUDIT_EVENT` with a customer subject and an outcome | `audit_events` with `subject_customer_id` and `outcome` (added in `0005`) | Only staff and system actions are written so far, all with `outcome = 'succeeded'`. |
| — | `staff_login_failures`, `customer_auth_attempts` | Sign-in and registration throttling. |

## Known gaps in the applied schema

These are differences from the rules in this draft that a later migration
should close. Applied migrations are immutable, so each fix is a new numbered
file.

Migration `0005` closed four earlier gaps:

- Order money and tax rates are now checked by triggers. A rebuilt table with
  `CHECK` constraints would have cascade-deleted `order_events`.
- The tax-rate check on `restaurant_ordering` now rejects `.` and `1.2.3`.
- Customers now see hours built from `restaurant_ordering.hours_json`. The CSV
  `restaurants.hours_json` text is used only when a restaurant has no ordering
  hours. Both columns remain.
- `audit_events` gained `subject_customer_id`, `outcome`, and lookup indexes.

Open:

1. **`orders.status` has no payment states.** The allowed values are
   `received`, `preparing`, `ready`, `completed`, and `cancelled`. Step 3
   must add a state for an order waiting for payment, or keep unpaid orders
   out of `orders` until Stripe confirms payment.

## Proposed tables and boundaries

Shapes below are logical (camelCase). Applied tables use snake_case columns and
`*_json` columns for embedded data; candidate tables will follow the same
conventions when their migrations are written. Each section says whether its
tables are applied or candidates.

### 1. Restaurants and active catalog pointer

#### `restaurants`

**Applied** (`0001`). One row per location. Bounded location-owned data that
is generally read with restaurant details is embedded; the applied table stores
the address as flat columns and hours, service modes, and external references
as JSON columns:

```text
{
  id,
  name,
  status,
  address: { ... },
  timezone,
  location: { ... },                 // coordinates if approved
  hours: [ ... ],                    // bounded weekly schedule
  serviceModes: [ ... ],             // pickup/delivery capabilities
  externalRefs: { ... },             // approved provider IDs only
  createdAt,
  updatedAt
}
```

Holiday exceptions, temporary closures, delivery coverage, and provider
eligibility may need separate records or services; confirm before adding them.
The displayed hours for one Rochester store are observations, not approved
business data.

#### `restaurant_catalogs`

**Applied** (`0001`). One small pointer row per restaurant:

```text
{
  restaurantId,                      // primary key
  activeReleaseId,
  updatedAt
}
```

Changing the pointer is the publish operation's atomic cutover (a
single-row update). If multiple
restaurants share a catalog, they may point to the same release; the supported
catalog scope and shared-publishing workflow need confirmation.

### 2. Catalog and product customization

#### `catalog_releases`

**Applied** (`0001`). One row per catalog release. Each CSV import publishes a
new release. Admin edits from the CMS (step 7) change the published release in
place, guarded by `updated_at` and recorded in `audit_events`; see
[CMS catalog editing](../features/cms/backend/catalog-editing.md). Store release
metadata and the bounded category navigation (`categories_json`) in the release
row; do not embed the entire catalog's products here.

```text
{
  id: releaseId,
  scopeId,
  version,
  status,                            // draft, published, retired
  categories: [
    { id, name, displayOrder, parentId? }
  ],
  createdAt,
  publishedAt?
}
```

A CSV import creates a new release, validates its product rows, and then
updates each restaurant's active release pointer in the same batch. Single
CMS edits change the published release in place (decided 2026-12-17), so a
release is not a frozen snapshot: the audit log holds the old and new values.
Drafts, scheduling, rollback, and release cleanup are not decided.

#### `catalog_products`

**Applied** (`0001`), keyed by `(release_id, product_id)`. One row per product
per release. This is the product configurator aggregate: variants and their
bounded modifier groups/options are read together and usually published
together, so they are stored in `variants_json`.

```text
{
  releaseId,
  productId,                         // stable identity across releases
  name,
  description?,
  mediaRefs: [ ... ],                // media_refs_json
  categoryIds: [ ... ],              // category_ids_json; bounded, categories in release
  displayOrder?,
  status,
  variants: [                        // variants_json
    {
      variantId,                     // unique within the release
      name,
      sku?,
      status,
      nutrition?: { ... },
      allergens?: [ ... ],
      modifierGroups: [
        {
          groupId,
          slotKey,                   // distinct repeated slot identity
          title,
          presentationHint?,
          minSelect,
          maxSelect,
          displayOrder,
          options: [
            {
              optionId,
              name,
              displayOrder,
              defaultSelected?,
              minQuantity?,
              maxQuantity?,
              priceAdjustment?: { amount, currency, type }
            }
          ]
        }
      ],
      recommendations: [
        { productId, variantId?, displayOrder }
      ]
    }
  ],
  updatedAt
}
```

The shape supports products with no modifier groups, per-variant groups,
required/optional selection bounds, repeated slots, defaults, quantity limits,
and optional recommendations without prescribing every product to have every
feature. Option labels and price rules must come from the authoritative
Crunchicks catalog. Conditional visibility should be modeled only after real
conditions are confirmed; do not create an unrestricted executable rule blob.

Observed variability supports this aggregate: the Chicken Over Rice modal
showed no visible modifier group; wing flavors varied by pack size and included
separate first/second slots for 12pc; family meal selection bounds varied;
combo selectors did not always align with card descriptions. These are sample
observations only. See the [catalog research](../features/menu/frontend/catalog-research.md).

#### `restaurant_menu_entries`

**Applied** (`0001`), keyed by `(restaurant_id, release_id, variant_id)`. Keep
restaurant-scoped commercial availability separate from reusable product
identity. One row per restaurant/release/variant:

```text
{
  restaurantId,
  releaseId,
  productId,
  variantId,
  price: { amount, currency },       // price_amount exact decimal text + currency
  availability,                      // availability_json
  fulfillmentModes?: [ ... ],        // fulfillment_modes_json; only if approved as a price/availability dimension
  effectiveFrom?,
  effectiveTo?,
  updatedAt
}
```

The inspected prices are one store-scoped snapshot and do not prove price
variation between stores or fulfillment modes. If the client confirms shared
pricing, avoid duplicate per-store values without a demonstrated need. If
availability becomes high-volume or independently updated, separate its
lifecycle from catalog release data.

### 3. Identity and access control

**Applied** (`0002`, `0003`). Staff and customers are separate identities with
separate sessions, so a customer session can never reach the CMS. Contracts:
[CMS authentication](../features/cms/backend/authentication.md) and
[customer accounts](../features/login-signup/backend/accounts.md).

| Table | Row boundary |
|---|---|
| `staff_users` | One CMS account: unique normalized email, display name, `role` (`admin` or `editor`), `status` (`active` or `disabled`), password hash. |
| `staff_sessions` | One staff session per row, keyed by the SHA-256 of the token, with user foreign key (cascade delete) and Unix-second expiry. |
| `staff_login_failures` | One failed staff sign-in per row, by throttle key and Unix-second time. |
| `customers` | One customer account: unique normalized email, `email_verified_at` (NULL until email can be sent), names, optional phone, `status`, password hash. |
| `customer_sessions` | One customer session per row, keyed by the SHA-256 of the token, with customer foreign key (cascade delete) and Unix-second expiry. |
| `customer_auth_attempts` | One failed sign-in or one registration (successful or not) per row, by throttle key and Unix-second time. |

Never store plaintext passwords or raw session tokens. D1 has no automatic
expiry; the staff and customer repositories delete expired sessions and old
throttle rows at each sign-in, using the `expires_at` and time indexes. Until email verification
exists, a customer's email is only a claim: never link guest orders to an
account by email.

**Candidate:**

| Table | Proposed row boundary |
|---|---|
| `saved_addresses` | Separate customer-owned rows if address-book persistence is approved (likely with courier delivery). Keeps the customer row small and allows explicit access and retention rules. |
| Staff roles/permissions | A `role` column covers `admin` and `editor`. Add a roles or permissions table only if step 7 needs permissions finer than two roles. |

### 4. Cart and configuration

**Not implemented and not planned.** The bag lives in the browser and holds
product, variant, and option IDs only. `POST /api/v1/orders/quote` prices it,
and placing an order prices it again; a total that differs from what the
customer saw is refused. See the
[orders contract](../features/checkout/backend/orders.md).

If a server-side cart is later required (for example a bag shared across
devices), the earlier candidate still applies: a `carts` row for owner,
restaurant, fulfillment mode, and status, and a separate `cart_lines` table
for configured line snapshots, because no line-count limit is approved. The
multi-store rule, guest identity, sign-in merge, and expiry would have to be
decided first.

### 5. Orders, payments, and tracking

Contract: [orders](../features/checkout/backend/orders.md).

#### `restaurant_ordering`

**Applied** (`0004`). One row per restaurant, entered by an admin in the CMS:
`accepts_orders`, `tax_rate_percent`, `prep_minutes` (5–180), and
`hours_json` (`[{ "day": 0-6, Monday is 0, "open": "10:30", "close": "23:00" }]`).
The row is cascade-deleted with its restaurant and survives CSV imports
otherwise. Ordering is unavailable for a restaurant without this row.

#### `orders`

**Applied** (`0004`). One accepted pickup order for one restaurant:

```text
{
  id,                                // random, at least 20 characters; the order link
  number,                            // short number shown to staff and customer
  idempotencyKey,                    // unique; a repeated request returns the first order
  customerId?,                       // NULL for guests; SET NULL if the account is deleted
  restaurantId,                      // no foreign key
  restaurant,                        // restaurant_json: name and address snapshot
  fulfillmentMode,                   // 'pickup' or 'delivery' (only pickup is offered)
  status,                            // received, preparing, ready, completed, cancelled
  contactName, contactPhone,
  readyAt, isAsap,                   // Unix seconds
  includeUtensils,
  items: [                           // items_json
    { productId, variantId, name, variantName?, options: [label],
      quantity, unitPrice, lineTotal }
  ],
  currency, subtotal, taxRatePercent, tax, total,
  createdAt, updatedAt               // Unix seconds
}
```

Snapshots are kept even if catalog rows or the restaurant are later edited or
removed. Indexes: `(restaurant_id, status, ready_at)` for the staff order
list and `(customer_id, created_at)` for order history.

A multi-store checkout, if approved, needs a parent checkout or order group
and separate restaurant orders; do not infer that design.

#### `order_events`

**Applied** (`0004`). Append-only status history: one row per change with
`order_id` (cascade delete), `status`, Unix-second `occurred_at`, and
`actor_type` (`customer`, `staff`, `system`) plus `actor_id`. Indexed by
`(order_id, occurred_at)` for the tracking timeline.

#### Payment tables

**Candidate, step 3.** Stripe hosted checkout is approved.

| Table | Why separate |
|---|---|
| `payment_attempts` | Payment state changes independently and an order may have several attempts. Store provider, Stripe Checkout Session and PaymentIntent IDs, status, amount, currency, and idempotency metadata only. Never store card data or provider secrets. |
| `payment_provider_events` | Deduplicate verified webhooks with a unique `(provider, provider_event_id)` and record processing state. Do not store unrestricted raw webhook payloads. |

Step 3 must also decide how unpaid orders are represented (see
[Known gaps](#known-gaps-in-the-applied-schema)), refund states and who may
issue refunds, and webhook retention.

### 6. Offers and rewards

**Offers are candidates (step 5). The rewards tables are applied** (`0011`, `0012`); see the
[rewards plan](../features/rewards/rewards-plan.md#tables).

| Table | Proposed row boundary |
|---|---|
| `offers` | One campaign/offer with status, display content, and active window. Eligibility and discount calculations are not defined here. |
| `offer_redemptions` | One immutable redemption record referencing offer, order, and optionally customer; stores accepted discount and time. |
| `reward_accounts` | Applied: one row per customer with points, with a copy of the balance. |
| `reward_ledger_entries` | Applied: append-only points changes, referencing the customer and optionally the order. This is the record; the balance changes in the same batch. |

Offer stacking, limits, qualification, and expiration require business approval. `orders` will need discount
columns when offers apply.

### 7. Cross-domain audit and CMS authorization

**Applied, minimal** (`0002`). CMS authorization uses `staff_users.role` and is
enforced by backend dependencies. `audit_events` is append-only and written
through `app/core/audit.py` in the same D1 batch as the change it records. The
actions written today:

| Action | Resource |
|---|---|
| `staff.signed_in` | — |
| `staff.password_changed` | — |
| `catalog.imported` | `catalog_release` (or `restaurants` for a restaurants-only import) |
| `restaurant.ordering_changed` | `restaurant` |
| `product.created`, `product.updated`, `product.status_changed`, `product.options_updated` | `product` |
| `prices.changed` | `restaurant` (no resource when applied to every restaurant) |
| `restaurant.created`, `restaurant.updated` | `restaurant` |

Order status changes are recorded in `order_events`, not in the audit table.

Applied columns: `id`, `occurred_at` (UTC ISO text), `actor_type` (`staff` or
`system`), `actor_id` (no foreign key), `action`, `resource_type`,
`resource_id`, `request_id`, and `summary_json`; `0005` added
`subject_customer_id` (no foreign key) and `outcome` (`succeeded`, `failed`,
`denied`; default `succeeded`). Admins read it with `GET /api/v1/cms/activity`.

The applied table now covers the fields of the target record below. The
`changeSummary` is stored as `summary_json`:

```text
{
  id,
  occurredAt,                         // UTC timestamp text
  actor: { type, id? },               // internal ID only; no email or token
  subjectCustomerId?,                 // customer context, when applicable
  action,                             // controlled action code
  resource?: { type, id },            // affected resource, when applicable
  outcome,                            // controlled outcome code
  requestId?,                         // correlation with application logs
  changeSummary?: [                   // allowlisted, redacted values only
    { field, operation, previousValue?, currentValue? }
  ]
}
```

Keep the event separate from account, order, and catalog rows because the
history is unbounded and has independent access and retention needs. Store
references and minimal redacted summaries only; never copy raw request bodies,
credentials, tokens, payment details, unrestricted provider payloads, or
unnecessary personal data. Do not store generic before/after row dumps.
Include previous/current values only for explicitly allowlisted, non-sensitive
fields. Domain-specific status events and ledgers remain their authoritative
histories; an audit event may reference them but should not duplicate their
sensitive payloads.

Support and operations reads must be backend-authorized, scoped, and
paginated. Whether reads of sensitive customer records also create audit
events requires an approved policy. Retention, export, redaction/erasure, and
legal-hold behavior remain unresolved; do not delete or expire records until
those rules are approved.

## Logical relationships and consistency

D1 enforces foreign keys between columns (see the
[D1 persistence README](../features/foundation/backend/database/README.md) for
the cascade rules). References held inside JSON columns, and rules that depend
on status, still need a defined owner and validation path:

- `restaurant_catalogs.active_release_id` is a foreign key, but it must also
  point to a complete published release; update the pointer only after
  validating all release product rows.
- A `catalog_products` category ID (inside `category_ids_json`) must exist in
  its release; variant identifiers must be unique within the release, because
  menu entries are keyed by variant. Validate these in the seed and CSV import
  path.
- A `restaurant_menu_entries` row is foreign-keyed to its restaurant and
  `(release_id, product_id)`; that the restaurant is active and the variant
  exists in the product's `variants_json` is validated at the catalog/service
  boundary.
- A bag selection must belong to a group/slot available for that product
  variant and obey min/max/quantity rules. Never trust a client-submitted
  price or total.
- An order's snapshots are immutable after acceptance except through an
  explicitly authorized operational correction workflow.
- Order events, audit events, and future payment events are append-only and
  idempotently processed; enforce provider event uniqueness with a composite
  unique key.
- Reward ledger entries are append-only and must not be duplicated on retries.

D1 rejects explicit `BEGIN`/`COMMIT`. `D1Database.run_batch` is atomic in
`binding` mode (the deployed Worker) and `local` mode, so an audited change and
its audit event, or an order and its first event, are committed together
there. Batches over the remote HTTP API are not atomic; do not use `remote`
mode for multi-statement writes that must succeed together. Order, payment,
and reward workflows must define recovery and idempotency behavior rather than
assuming a distributed transaction with external providers.

## Indexes

Applied keys and indexes are listed per migration in the
[D1 persistence README](../features/foundation/backend/database/README.md).
Candidate indexes come from documented queries; confirm them against API
access patterns and `EXPLAIN QUERY PLAN` before adding them.

| Table | Key/index and use |
|---|---|
| `restaurants` | Applied: primary key `id`; `(name)` for ordered discovery. |
| `restaurant_catalogs` | Applied: primary key `restaurant_id`. |
| `catalog_releases` | Applied: primary key `id`, unique `(scope_id, version)`. Candidate: scope plus status for CMS release management. |
| `catalog_products` | Applied: primary key `(release_id, product_id)`; `(release_id, status, display_order)` for menu reads. Category browsing filters `category_ids_json` in application code. |
| `restaurant_menu_entries` | Applied: primary key `(restaurant_id, release_id, variant_id)`, read by its `(restaurant_id, release_id)` prefix. |
| `staff_users`, `customers` | Applied: unique normalized email. |
| `staff_sessions`, `customer_sessions` | Applied: primary key token hash; `(user_id)` / `(customer_id)`; `(expires_at)` for cleanup. |
| `staff_login_failures`, `customer_auth_attempts` | Applied: `(throttle_key, time)` for throttling; `(time)` for cleanup. |
| `restaurant_ordering` | Applied: primary key `restaurant_id`. |
| `orders` | Applied: unique `idempotency_key`; `(restaurant_id, status, ready_at)` for the staff list; `(customer_id, created_at)` for history. |
| `order_events` | Applied: `(order_id, occurred_at)` for the timeline. |
| `audit_events` | Applied: `(occurred_at, id)`; from `0005`, `(subject_customer_id, occurred_at, id)`, `(resource_type, resource_id, occurred_at, id)`, and `(actor_id, occurred_at, id)`. |
| `payment_attempts` | Candidate: `(order_id, created_at)`; idempotency uniqueness from the step 3 contract. |
| `payment_provider_events` | Candidate: unique `(provider, provider_event_id)` for deduplication. |
| `reward_ledger_entries` | Applied: `(customer_id, seq)` for history; unique `(order_id, kind)`, so an order earns once. |

Use `NOT NULL`, `CHECK`, `json_valid`/`json_type`, unique, and foreign key
constraints for documented stable columns and types. Enforce JSON internal
shape, cross-row rules, authorization, product-option membership, conditional
modifier behavior, and business calculations in services. Add composite,
partial, and expression indexes only when their semantics and access pattern
are established.

## Data migration and verification approach

Schema changes are numbered SQL migrations in `backend/migrations/`, shared by
wrangler and `python -m scripts.d1.migrate`; the commands and rules are in the
[D1 persistence README](../features/foundation/backend/database/README.md). Each
later step adds its own migration. Data backfills and seeds are separate,
reviewed, idempotent scripts that:

1. Declare preconditions, affected tables, and expected row counts.
2. Are resumable and batch large changes where practical.
3. Are tested against isolated representative, malformed, and already-migrated
   rows.
4. Provide verification queries and rollback or forward-recovery steps.
5. Require explicit authorization and backup planning for destructive remote
   changes.

Database tests should use an isolated local D1/SQLite database and verify
constraints, unique/composite keys, foreign keys, atomic updates, migration
idempotency, and relevant access patterns. Do not claim migration or index
verification without executing it.

## Implementation sequence

1. Done: Cloudflare D1 with local, remote, and Worker binding access; string
   IDs; exact decimal-text money; local SQLite tests (`0001`).
2. Done: staff accounts, sessions, throttling, and a minimal audit trail
   (`0002`); customer accounts and sessions (`0003`); restaurant ordering
   settings, pickup orders, and status history (`0004`); money and tax-rate
   triggers and audit columns (`0005`). Step 7, editing single CMS items,
   needed no schema change.
3. Next, step 3 (payment): decide how unpaid orders are stored, and add the
   payment tables.
4. Later steps add their own migrations: delivery columns (step 4), offers
   (step 5), rewards (step 6), and image references (step 8).
5. Before release: confirm the authoritative Crunchicks catalog, its store
   scope, price and availability behavior, and publishing workflow; then
   revise the catalog constraints and indexes through new migrations as
   needed.

## Decisions

Decided:

- **Provider and access:** Cloudflare D1. The deployed API is a Cloudflare
  Python Worker using the native D1 binding, where batches are atomic.
- **Identity:** email and password for customers; separate CMS staff accounts
  with `admin` and `editor` roles.
- **Cart:** the bag lives in the browser; one restaurant per order; guests may
  order.
- **Payment provider:** Stripe hosted checkout.

Still open:

1. What is the authoritative Crunchicks catalog, including products,
   variants, modifiers, defaults, nutrition/allergens, current prices, and
   availability?
2. Is the catalog global, per restaurant, or shared by restaurant groups?
   Which prices/availability vary by restaurant or fulfillment mode?
3. Which entries are variants, bundles, or included components? How do
   selection limits, repeated groups, defaults, substitutions, and option
   price changes work?
4. Can an order span restaurants (user-reported, not verified)?
5. Payment states, refunds, and webhook retention for Stripe (step 3); courier
   service, delivery fees, and tracking (step 4).
6. Offer eligibility/stacking and reward earning/redemption/reversal rules.
7. Catalog publishing, scheduling, and rollback; order, audit, and personal
   data retention; account erasure; and support access and audit policies.
8. Whether Workers KV is used for cacheable reads of published data.

Until these are resolved, treat the candidate tables here as a reviewable D1
design, not an approved feature implementation. Do not seed production data
from Popeyes observations or local mock fixtures.
