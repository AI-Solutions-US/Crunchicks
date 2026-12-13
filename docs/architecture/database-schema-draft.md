# Platform Database Domain Model and D1 Candidate Schema

## Status and scope

This is the cross-phase conceptual domain model and relational candidate
schema for the full-stack Crunchicks platform on Cloudflare D1 (SQLite-based),
the approved provider since 2026-12-13 (it replaced an earlier MongoDB mapping
before any production data existed). It is a design input, not a list of
applied tables.

| Status | Tables |
|---|---|
| **Applied** by `backend/migrations/0001_phase1_catalog.sql` | `restaurants`, `catalog_releases`, `catalog_products`, `restaurant_catalogs`, `restaurant_menu_entries` |
| **Candidate** (each needs an approved feature contract and its own numbered migration) | all other tables below |

The applied Phase 1 columns, constraints, indexes, migration commands, and
seed are canonical in the [D1 persistence README](../features/foundation/backend/database/README.md) and the
migration file; this draft does not repeat them column by column. Where the
logical shapes below differ from the applied tables (for example flat address
columns and `*_json` columns), the migration wins.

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
   foreign keys; validate them in services.
5. Keep order-time item, option, address, and monetary snapshots so later
   catalog edits cannot rewrite order history.
6. Store monetary values as exact decimal text (Phase 1: two fraction digits,
   enforced by `CHECK`) with an explicit ISO currency, and timestamps as UTC
   text. Map money to an exact API representation in feature contracts; never
   use binary floating-point (`REAL`) for authoritative totals.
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
- **Logical ER relationship**: describes domain cardinality; the table
  topology and candidate tables below show the physical choice.

## Conceptual ER diagram

This ER-style view communicates logical relationships across the platform.
The detailed Embed/Reference choices are in the next diagram and table
descriptions.

```mermaid
erDiagram
    USER ||--o{ AUTH_SESSION : references
    USER ||--o{ SAVED_ADDRESS : owns
    USER ||--o{ CART : owns_or_claims
    RESTAURANT ||--o{ CART : selected_for
    CART ||--o{ CART_LINE : references
    CART_LINE ||--o{ CONFIGURATION_SELECTION : embeds

    RESTAURANT ||--|| RESTAURANT_CATALOG : selects_release
    CATALOG_RELEASE ||--o{ CATALOG_PRODUCT : contains_rows
    CATALOG_PRODUCT }o--o{ MENU_CATEGORY : category_ids
    CATALOG_PRODUCT ||--|{ PRODUCT_VARIANT : embeds
    PRODUCT_VARIANT ||--o{ MODIFIER_GROUP : embeds
    MODIFIER_GROUP ||--o{ MODIFIER_OPTION : embeds
    PRODUCT_VARIANT ||--o{ RESTAURANT_MENU_ENTRY : priced_by
    RESTAURANT ||--o{ RESTAURANT_MENU_ENTRY : offers
    CATALOG_PRODUCT }o--o{ CATALOG_PRODUCT : recommends

    USER ||--o{ ORDER : places
    RESTAURANT ||--o{ ORDER : fulfills
    ORDER ||--|{ ORDER_ITEM : embeds_snapshot
    ORDER_ITEM ||--o{ ORDER_ITEM_SELECTION : embeds_snapshot
    ORDER ||--o{ ORDER_STATUS_EVENT : references
    ORDER ||--o{ PAYMENT_ATTEMPT : references
    PAYMENT_ATTEMPT ||--o{ PAYMENT_PROVIDER_EVENT : references

    OFFER ||--o{ OFFER_REDEMPTION : redeemed_by
    ORDER ||--o{ OFFER_REDEMPTION : applied_to
    USER ||--o| REWARD_ACCOUNT : has
    REWARD_ACCOUNT ||--o{ REWARD_LEDGER_ENTRY : references
    USER }o--o{ ROLE : role_ids
    ROLE ||--o{ PERMISSION : embeds_codes
    USER o|--o{ AUDIT_EVENT : actor_when_user
    USER o|--o{ AUDIT_EVENT : customer_subject
```

## D1 table topology

```mermaid
flowchart LR
    subgraph Restaurant["Restaurant boundary"]
        R["restaurants (applied)<br/>hours, service modes: JSON EMBED"]
        RC["restaurant_catalogs (applied)<br/>active_release_id: POINTER"]
    end

    subgraph Catalog["Published catalog"]
        CR["catalog_releases (applied)<br/>category summaries: JSON EMBED"]
        CP["catalog_products (applied)<br/>variants + modifier groups + options: JSON EMBED"]
        ME["restaurant_menu_entries (applied)<br/>price + currency + availability"]
        CR -->|release_id FK| CP
        RC -->|active_release_id FK| CR
        CP -->|release_id, product_id FK| ME
        R -->|restaurant_id FK| RC
        R -->|restaurant_id FK| ME
    end

    subgraph Identity["Identity and authorization"]
        U["users"]
        S["auth_sessions<br/>token hash, expiry"]
        A["saved_addresses"]
        RO["roles<br/>permission codes"]
        U -->|userId reference| S
        U -->|userId reference| A
        U -->|roleIds references| RO
    end

    subgraph Ordering["Customer ordering"]
        C["carts<br/>owner, restaurant, fulfillment, quote"]
        CL["cart_lines<br/>configured product snapshots"]
        O["orders<br/>item/selection/address snapshots"]
        OE["order_status_events"]
        PA["payment_attempts"]
        PE["payment_provider_events"]
        U -->|owner reference| C
        R -->|restaurantId reference| C
        C -->|cartId reference| CL
        U -->|customer reference| O
        R -->|restaurantId reference| O
        O -->|orderId reference| OE
        O -->|orderId reference| PA
        PA -->|paymentAttemptId reference| PE
    end

    subgraph Engagement["Offers and rewards"]
        OF["offers"]
        OR["offer_redemptions"]
        RA["reward_accounts"]
        RL["reward_ledger_entries"]
        OF -->|offerId reference| OR
        O -->|orderId reference| OR
        U -->|userId reference| RA
        RA -->|accountId reference| RL
    end

    AU["audit_events<br/>append-only actor/customer/resource references"]
    U -->|actorId reference| AU
    U -->|subjectCustomerId reference| AU
```

This is a boundary map, not a schema export. Only the five catalog/restaurant
tables are applied; all others are candidates. It intentionally separates
potentially unbounded event/ledger histories and store-specific
availability/pricing from bounded configuration aggregates.

## Proposed tables and boundaries

Shapes below are logical. Applied Phase 1 tables use snake_case columns and
`*_json` columns for embedded data; candidate tables will follow the same
conventions when their migrations are written.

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

**Applied** (`0001`). One row per immutable catalog release. Store release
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

Keep published releases immutable. Create a new release, validate its
associated product rows, then atomically update the restaurant's active
release pointer. Scheduling, rollback, and release cleanup policy are TBD.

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

**Candidate.**

| Table | Proposed row boundary |
|---|---|
| `users` | One account profile and status per user. Store normalized unique email if email identity is approved. Do not store plaintext passwords. |
| `auth_sessions` | One session per row with user foreign key, token hash, created/expiry/revocation timestamps. Do not store raw session tokens. |
| `saved_addresses` | Separate user-owned rows if address-book persistence is approved; this keeps the user row small and allows explicit access/retention. |
| `roles` | Role row with a bounded permission-code list (JSON column or a `role_permissions` table). Users reference role IDs (for example a `user_roles` table), not copied authoritative permission claims. |

Use unique keys for normalized email and session token hashes. D1 has no
automatic expiry; expired-session cleanup is a scheduled delete that is allowed
only after expiry/revocation and cleanup semantics are approved. Authentication provider, verification/recovery, session lifetime,
cookie/CSRF policy, and role scopes remain unresolved.

### 4. Cart and configuration

#### `carts` and `cart_lines`

**Candidate.** One row per cart stores ownership, restaurant and fulfillment
context, and an optional quote:

```text
{
  id,
  owner: { userId? , guestSessionId? },
  restaurantId,
  fulfillmentMode,
  status,
  quote?: { subtotal, taxes, fees, discounts, total, currency, expiresAt },
  expiresAt?,
  updatedAt
}
```

`cart_lines` stores one configured line per row, references `cart_id` with a
foreign key, and contains the line and selection snapshots. Keep it separate
because no product-approved maximum line count exists yet. The
backend must validate line ownership when reading or updating a cart. Cart
prices and quotes are not authoritative at checkout; the backend revalidates
availability, modifiers, price, taxes, fees, and discounts.

The conservative proposal is one restaurant per cart. Multi-store cart support
was user-reported but not verified; settle this before implementing the
restaurant ownership shape. Guest cart identity, sign-in merge, expiry, and
retention are also open.

### 5. Orders, payments, and tracking

#### `orders`

**Candidate.** One accepted order per restaurant fulfillment aggregate in the
conservative single-store model. Store bounded item and selection snapshots
(as JSON or `order_items` rows, to be decided), and the order-time delivery
address when required:

```text
{
  id,
  userId?,
  guestReference?,
  restaurantId,
  fulfillmentMode,
  status,
  currency,
  totals: { subtotal, taxes, fees, discounts, total },
  items: [
    {
      productId?,
      variantId?,
      productNameSnapshot,
      variantNameSnapshot,
      quantity,
      unitPrice,
      lineTotal,
      selections: [
        { groupName, slotKey, optionName, quantity, priceAdjustment }
      ]
    }
  ],
  deliveryAddressSnapshot?,
  idempotencyKey,
  createdAt,
  acceptedAt?
}
```

Snapshot values are retained even if catalog rows are later edited or
retired. A multi-store checkout, if approved, needs a parent checkout/order
group and separate restaurant fulfillment orders; do not infer that design.

#### Separate append-only operational tables

**Candidate.**

| Table | Why separate |
|---|---|
| `order_status_events` | Status history can grow over an order's lifetime; each event references `orderId` and includes status, timestamp, source, and minimal provider reference. |
| `payment_attempts` | Payment lifecycle is independently updated and may have multiple attempts; store provider/reference/status/amount/currency/idempotency metadata only. Never store card data or provider secrets. |
| `payment_provider_events` | Deduplicate verified callbacks by provider event ID and record processing state. Avoid unrestricted raw webhook payload storage. |

Provider confirmation, payment state transitions, refunds/voids, webhook
verification/retention, taxes, fees, fulfillment provider, and tracking source
remain undecided. Do not add provider-specific shapes before approval.

### 6. Offers and rewards

**Candidate.**

| Table | Proposed row boundary |
|---|---|
| `offers` | One campaign/offer with status, display content, and active window. Eligibility and discount calculations are not defined here. |
| `offer_redemptions` | One immutable redemption record referencing offer, order, and optionally user; stores accepted discount and time. |
| `reward_accounts` | One account per eligible user; a cached balance may be maintained but is not the sole audit source. |
| `reward_ledger_entries` | Separate append-only points changes referencing account and optional order/redemption. Do not embed an unbounded ledger in the account. |

Offer stacking, limits, qualification, expiration, points earning/redemption,
reversals, and guest eligibility require business approval. Keeping ledger
entries separate avoids unbounded arrays but means balance/ledger consistency
needs an explicit atomicity or idempotent workflow decision.

### 7. Cross-domain audit and CMS authorization

**Candidate.** CMS authorization uses the `users` and `roles` references above
and must be enforced by backend services. `audit_events` is a cross-domain,
append-only table for auditable security-sensitive actions and material changes,
including CMS writes and approved customer-support actions. It gives authorized
support staff a searchable investigation trail by customer or affected
resource; it is not a public customer activity feed or a replacement for
domain-specific order, payment, or rewards history.

Proposed row boundary:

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

Keep the event separate from user, order, and catalog rows because the
history is unbounded and has independent access and retention needs. Store
references and minimal redacted summaries only; never copy raw request bodies,
credentials, tokens, payment details, unrestricted provider payloads, or
unnecessary personal data. Do not store generic before/after row dumps.
Include previous/current values only for explicitly allowlisted, non-sensitive
fields; omit or redact all other values.
Domain-specific status events and ledgers remain their authoritative histories;
an audit event may reference them but should not duplicate their sensitive
payloads.

Support and operations reads must be backend-authorized, scoped, and paginated;
do not expose the table directly or rely on UI visibility for access
control. Whether reads of sensitive customer records also create audit events
requires an approved policy. Retention, export, redaction/erasure obligations,
and any legal-hold behavior remain unresolved; do not delete or expire records
until those rules are approved. If an audit event must be guaranteed alongside
a domain write, choose and test a D1-supported atomic write or durable outbox
strategy before implementation rather than silently dropping audit writes.

## Logical relationships and consistency

D1 enforces foreign keys between columns (applied in Phase 1; see the
[D1 persistence README](../features/foundation/backend/database/README.md) for the exact cascade rules). References
held inside JSON columns, and rules that depend on status, still need a defined
owner and validation path:

- `restaurant_catalogs.active_release_id` is a foreign key, but it must also
  point to a complete published release; update the pointer only after
  validating all release product rows.
- A `catalog_products` category ID (inside `category_ids_json`) must exist in
  its release; variant identifiers must be unique within the release, because
  menu entries are keyed by variant. Validate these in the seed/CMS publish
  path.
- A `restaurant_menu_entries` row is foreign-keyed to its restaurant and
  `(release_id, product_id)`; that the restaurant is active and the variant
  exists in the product's `variants_json` is validated at the catalog/service
  boundary.
- A cart selection must belong to a group/slot available for that product
  variant and obey min/max/quantity rules. Never trust a client-submitted
  total.
- An order's snapshots are immutable after acceptance except through an
  explicitly authorized operational correction workflow.
- Order events and payment events are append-only and idempotently processed;
  enforce provider event uniqueness with a composite unique key.
- Reward ledger entries are append-only and must not be duplicated on retries.

Prefer a single-statement atomic update when it satisfies an invariant (for
example updating a cart row with a conditional version/state check). D1 rejects
explicit `BEGIN`/`COMMIT` and remote HTTP batches are not atomic, so any
multi-statement invariant needs a D1-supported atomic mechanism designed with
the Backend Agent. Order/payment/reward workflows
must define recovery and idempotency behavior rather than assuming a distributed
transaction with external providers.

## Candidate indexes and validation

Phase 1 keys and indexes are applied as recorded in the
[D1 persistence README](../features/foundation/backend/database/README.md). The rest are candidates derived from
documented queries. Confirm them against API access patterns and
`EXPLAIN QUERY PLAN` before adding them:

| Table | Key/index and use |
|---|---|
| `users` | Unique normalized email, if email login is approved. |
| `auth_sessions` | Unique token hash; user ID plus expiry/revocation filters. |
| `saved_addresses` | `(userId)` for an authorized customer's saved-address list, if address-book persistence is approved. |
| `restaurants` | Applied: primary key `id`; `(name)` for ordered discovery. |
| `restaurant_catalogs` | Applied: primary key `restaurant_id`; active release pointer lookup. |
| `catalog_releases` | Applied: primary key `id`, unique `(scope_id, version)`. Candidate: scope plus status for CMS release management. |
| `catalog_products` | Applied: primary key `(release_id, product_id)`; `(release_id, status, display_order)` for menu reads. Category browsing filters `category_ids_json` in application code. |
| `restaurant_menu_entries` | Applied: primary key `(restaurant_id, release_id, variant_id)`, read by its `(restaurant_id, release_id)` prefix. |
| `carts` | Owner ID plus status/updated time; scheduled cleanup only if cart expiry/retention is approved. |
| `cart_lines` | `(cart_id, id)` for bounded line reads in deterministic order. |
| `orders` | Customer order history by `(userId, createdAt)`, restaurant queue by `(restaurantId, status, createdAt)`, and scoped idempotency key uniqueness. |
| `order_status_events` | `(orderId, createdAt)` for timeline reads. |
| `payment_attempts` | `(orderId, createdAt)` for the attempts belonging to an order; idempotency uniqueness is deferred to the API contract. |
| `payment_provider_events` | Unique `(provider, providerEventId)` for deduplication. |
| `reward_ledger_entries` | `(accountId, createdAt)` for account history. |
| `audit_events` | Customer subject and time for support investigations; resource and time for change history; actor and time for authorized operations review. |

Use `NOT NULL`, `CHECK`, `json_valid`/`json_type`, unique, and foreign key
constraints for documented stable columns and types. Enforce JSON internal
shape, cross-row rules, authorization, product-option membership, conditional
modifier behavior, and business calculations in services. Composite, partial,
and expression indexes should be added only when their semantics and access
pattern are established.

## Data migration and verification approach

Schema changes are numbered SQL migrations in `backend/migrations/`, shared by
wrangler and `python -m scripts.d1.migrate`; the commands and rules are in the
[D1 persistence README](../features/foundation/backend/database/README.md). Each later phase adds its own
migration. Data backfills and seeds are separate, reviewed, idempotent scripts
that:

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

## Suggested implementation sequence

1. Done: Cloudflare D1 with local/remote access modes, string IDs, exact
   decimal-text money, and local SQLite test setup. The production access
   topology remains open.
2. Confirm authoritative Crunchicks catalog, its restaurant/store scope, price
   and availability behavior, and publishing workflow; then revise the Phase 1
   catalog constraints and indexes through new migrations as needed.
3. Define identity/session and authorization scope, followed by cart ownership,
   size limits, and multi-store policy.
4. Define order/payment lifecycle, idempotency, and provider events before
   persisting payment flows or triggering provider side effects.
5. Define rewards accounting, offer rules, CMS/support roles, audit action and
   outcome vocabularies, audit-write consistency, retention, and catalog
   rollback/retention.
6. Implement in feature slices with numbered migrations, isolated database tests,
   API contract tests, and documented recovery procedures.

## Decisions required before implementation

1. Cloudflare D1 is the approved provider. Which production access topology
   is approved (remote HTTP query API, a Worker binding, or a backend near D1),
   and which D1-supported mechanism provides multi-statement atomicity? Is
   Workers KV limited to cacheable reads of published data?
2. What is the authoritative Crunchicks catalog, including products,
   variants, modifiers, defaults, nutrition/allergens, current prices, and
   availability?
3. Is the catalog global, per restaurant, or shared by restaurant groups?
   Which prices/availability vary by restaurant or fulfillment mode?
4. Which entries are variants, bundles, or included components? How do
   selection limits, repeated groups, defaults, substitutions, and option
   price changes work?
5. Can carts/orders span restaurants? Are guest carts supported, and what are
   ownership, merge, expiry, and line-count limits?
6. Which identity provider, account verification/recovery, session, and CMS
   role/scope rules apply?
7. Which payment and fulfillment providers are approved? Define taxes, fees,
   payment states, refunds, webhook verification, and tracking contracts.
8. What are offer eligibility/stacking and reward earning/redemption/reversal
   rules?
9. What catalog publishing, scheduling, rollback, audit retention, personal
   data retention, account-erasure rules, and support access/audit policies are
   required?

Until these are resolved, use the candidate tables here as a reviewable D1
design, not a complete approved feature implementation or provider-neutral
contract. The applied schema and migrations are tracked in
[`../features/foundation/backend/database/README.md`](../features/foundation/backend/database/README.md).
Do not seed production data from Popeyes observations or local mock fixtures.
