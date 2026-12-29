# Cloudflare D1 Persistence

## Status and decision

Cloudflare D1 is the approved persistence provider (decided 2026-12-13). It
replaces the earlier MongoDB foundation. MongoDB never held production data,
so no data migration was performed; the D1 database starts from versioned SQL
migrations and the Phase 1 demo seed. The MongoDB adapter, collection
validators, and scripts have been removed from the backend.

D1 is SQLite-based. These migrations exist; a deploy applies the pending ones:

| Migration | Feature | Tables |
|---|---|---|
| `0001_phase1_catalog.sql` | Restaurant discovery and published catalog | `restaurants`, `catalog_releases`, `catalog_products`, `restaurant_catalogs`, `restaurant_menu_entries` |
| `0002_staff_auth.sql` | CMS staff sign-in and audit | `staff_users`, `staff_sessions`, `staff_login_failures`, `audit_events` |
| `0003_customer_accounts.sql` | Customer accounts | `customers`, `customer_sessions`, `customer_auth_attempts` |
| `0004_orders.sql` | Pickup orders | `restaurant_ordering`, `orders`, `order_events` |
| `0005_schema_fixes.sql` | Checks and audit lookups | No new tables; see [Schema fixes](#schema-fixes-0005_schema_fixessql) |
| `0006_catalog_photos.sql` | Product and category photos | `catalog_photos`; see [photos](../../../cms/backend/photos.md) |
| `0007_food_ingredients.sql` | Food Studio | `food_ingredients`, `food_ingredient_photos`, `product_recipes`, `option_ingredients`; see [Food Studio](../../../cms/backend/food-studio.md) |
| `0008_recipe_style.sql` | Food Studio | `product_recipes.style`: how a dish comes apart; see [Food Studio](../../../cms/backend/food-studio.md#how-a-dish-comes-apart) |
| `0009_shared_choices.sql` | CMS | `shared_choice_lists`: choices many products share; see [shared choices](../../../cms/backend/shared-choices.md) |
| `0010_pictures.sql` | CMS | `ai_made` on both photo tables, and `media_files`: photos while R2 is off; see [picture maker](../../../cms/backend/picture-maker.md) and [photos](../../../cms/backend/photos.md#storage) |
| `0011_rewards.sql` | Rewards | `reward_program` and `rewards`: settings and what customers get for points; see [reward list](../../../rewards/backend/reward-list.md) |
| `0012_reward_points.sql` | Rewards | `reward_accounts` and `reward_ledger_entries`, and `orders.reward_points`; see [points](../../../rewards/backend/points.md) |

Later steps add their own numbered migrations when their feature contracts are
approved. The applied ER diagram, the candidate tables, and the known gaps in
the applied schema are in
[`database-schema-draft.md`](../../../../architecture/database-schema-draft.md).

## How the backend reaches D1

[`D1Database`](../../../../../backend/app/db/d1.py) issues the same
parameterized SQL in three modes. `CRUNCHICKS_D1_MODE` selects `local` or
`remote`; the deployed Worker ([`backend/worker.py`](../../../../../backend/worker.py))
selects `binding` itself.

| Mode | Backing store | Use | `run_batch` atomic |
|---|---|---|---|
| `local` (default) | SQLite file at `CRUNCHICKS_D1_LOCAL_PATH` (default `.data/d1-local.sqlite`), with `PRAGMA foreign_keys = ON` to match D1 | Development, Compose, and tests | Yes |
| `remote` | Cloudflare D1 HTTP query API, `POST /accounts/{account}/d1/database/{database}/query` with a bearer API token | A FastAPI process outside a Worker reaching the real D1 database `261ec49b-95fd-416d-a4f6-7ab5f3d86d06` | No |
| `binding` | The native D1 binding `crunchicks_binding` of the Cloudflare Python Worker; no API token | The deployed API | Yes |

Remote mode requires `CRUNCHICKS_D1_ACCOUNT_ID`, `CRUNCHICKS_D1_DATABASE_ID`,
and `CRUNCHICKS_D1_API_TOKEN` (a token with D1 edit permission). Settings
validation fails at startup if any is missing. The token is a `SecretStr` and is
never logged or returned in errors.

Every database failure (unreachable API, HTTP/auth error, SQL error, missing
table) raises `DatabaseUnavailableError`. The API maps it to
`503 service_unavailable`, and `/ready` returns `503` until the database
answers `SELECT 1`. A failure is never converted into mock or empty success.

The binding `crunchicks_binding` is declared in
[`backend/wrangler.jsonc`](../../../../../backend/wrangler.jsonc). Wrangler CLI
commands use it by name, and the Worker entry point passes it to
`D1Database.from_binding`.

## Migrations

- One schema source: numbered SQL files in
  [`backend/migrations/`](../../../../../backend/migrations/), named
  `NNNN_description.sql`. `wrangler.jsonc` points `migrations_dir` at the same
  folder.
- Applied names are recorded in `d1_migrations`, the table wrangler itself
  uses, so `wrangler d1 migrations apply` and `python -m scripts.d1.migrate` see
  the same history on the same database.
- Migrations are explicit. Application startup never creates or changes
  tables.
- An applied migration is immutable; add a new numbered file instead.
- Do not put `BEGIN`/`COMMIT` in migration files; D1 rejects explicit
  transaction statements. The Python runner applies each file plus its
  tracking insert in one local transaction.
- Test each migration against an isolated local database (the pytest suite and
  `wrangler ... --local`) before applying it remotely. Never run destructive
  statements against remote D1 without explicit approval.

Commands, from `backend/`:

```powershell
python -m scripts.d1.migrate --status     # applied/pending for the configured mode
python -m scripts.d1.migrate              # apply pending (local file, or remote over HTTP)
npx wrangler d1 migrations apply crunchicks_binding --local    # wrangler's local D1 (workerd)
npx wrangler d1 migrations apply crunchicks_binding --remote   # real D1; preferred for remote
```

Remote wrangler commands require `npx wrangler login` (or a
`CLOUDFLARE_API_TOKEN`) for the account that owns the database.

## Phase 1 schema (`0001_phase1_catalog.sql`)

| Table | Key | Purpose |
|---|---|---|
| `restaurants` | `id` (public string ID) | Store identity, flat address columns used by search, optional coordinates, `hours_json`, `service_modes_json`, `external_refs_json`. |
| `catalog_releases` | `id`; unique `(scope_id, version)` | Release metadata, `status` in `draft`/`published`/`retired`, embedded `categories_json`. |
| `catalog_products` | `(release_id, product_id)` | Product per release, with `variants_json` (variants, modifier groups, options, recommendations). Variants carry no store prices. |
| `restaurant_catalogs` | `restaurant_id` | Pointer from a restaurant to its active release. |
| `restaurant_menu_entries` | `(restaurant_id, release_id, variant_id)` | Store price (`price_amount` exact decimal text plus `currency`), `availability_json`, `fulfillment_modes_json`, optional effective window. |

Integrity enforced in the database:

- Foreign keys: products → release (cascade delete); catalog pointer →
  restaurant (cascade) and release; menu entry → restaurant (cascade) and →
  `(release_id, product_id)` product (cascade).
- `CHECK` constraints: non-empty identifiers/names, release status values,
  coordinate ranges and both-or-neither coordinates, `json_valid` plus the
  array/object type of every JSON column, three-letter currency, and
  `price_amount` as non-negative decimal text with exactly two fraction digits
  (for example `10.89`).
- Indexes: `restaurants(name)` for ordered discovery;
  `catalog_products(release_id, status, display_order)` for menu reads. Menu
  entries are read by the primary-key prefix `(restaurant_id, release_id)`.

Rules that stay in application code:

- Variant IDs must be unique within a release, because menu entries are keyed
  by variant. The seed prefixes variant IDs with the product ID and refuses to
  build a release with a collision.
- The internal shape of the JSON documents (variant, modifier group, option) is
  validated by the Pydantic records in `app/features/menu/models.py` when read.
- Only `published` releases are served. Availability and effective-date
  windows are evaluated by `MenuService`.

## Staff and audit schema (`0002_staff_auth.sql`)

Contract: [CMS authentication](../../../cms/backend/authentication.md).

| Table | Key | Purpose |
|---|---|---|
| `staff_users` | `id`; unique `email` | CMS account: lower-case trimmed email, display name, `role` (`admin`/`editor`), `status` (`active`/`disabled`), password hash. |
| `staff_sessions` | `token_hash` (SHA-256, 64 characters) | Session with `user_id` → `staff_users` (cascade delete) and Unix-second `created_at`/`expires_at`. |
| `staff_login_failures` | none | One row per failed sign-in: `throttle_key`, Unix-second `failed_at`. |
| `audit_events` | `id` | Append-only: `occurred_at` (UTC ISO text), `actor_type` (`staff`/`system`), `actor_id` (no foreign key, so history outlives accounts), `action`, optional resource type and ID, `request_id`, `summary_json` object. `0005` adds `subject_customer_id` and `outcome`. |

Indexes: sessions by `user_id` and by `expires_at`; failures by
`(throttle_key, failed_at)` and by `failed_at`; audit by `(occurred_at, id)`.
Expired sessions and old failures are deleted by the staff repository at
sign-in. Audit events are written in the same `run_batch` as the change they
describe ([audit log](../../../audit-log/backend/README.md)).

## Customer schema (`0003_customer_accounts.sql`)

Contract: [customer accounts](../../../login-signup/backend/accounts.md).

| Table | Key | Purpose |
|---|---|---|
| `customers` | `id`; unique `email` | Account: lower-case trimmed email, `email_verified_at` (NULL until email can be sent), first and last name, optional phone, `status` (`active`/`disabled`), password hash. |
| `customer_sessions` | `token_hash` (SHA-256, 64 characters) | Session with `customer_id` → `customers` (cascade delete) and Unix-second `created_at`/`expires_at`. |
| `customer_auth_attempts` | none | One row per failed sign-in and per registration (successful or not): `throttle_key`, Unix-second `attempted_at`. |

Indexes: sessions by `customer_id` and by `expires_at`; attempts by
`(throttle_key, attempted_at)` and by `attempted_at`. Expired sessions and old
attempts are deleted at sign-in. Customer and staff
tables are separate, so a customer session can never reach the CMS. An
unverified email is only a claim: never link guest orders to an account by
email.

## Orders schema (`0004_orders.sql`)

Contract: [orders](../../../checkout/backend/orders.md).

| Table | Key | Purpose |
|---|---|---|
| `restaurant_ordering` | `restaurant_id` → `restaurants` (cascade delete) | Admin settings: `accepts_orders` (0/1), `tax_rate_percent` (decimal text), `prep_minutes` (5–180), `hours_json` array of `{day, open, close}` with Monday as day 0. |
| `orders` | `id` (random, at least 20 characters); unique `idempotency_key` | One pickup order: short `number`, optional `customer_id` → `customers` (`ON DELETE SET NULL`), `restaurant_id` with **no** foreign key plus `restaurant_json` snapshot, `fulfillment_mode`, `status` (`received`/`preparing`/`ready`/`completed`/`cancelled`), contact name and phone, Unix-second `ready_at`, `is_asap`, `include_utensils`, `items_json` snapshot array, `currency`, and decimal-text `subtotal`, `tax_rate_percent`, `tax`, `total`. |
| `order_events` | `id` | Append-only status history: `order_id` → `orders` (cascade delete), `status`, Unix-second `occurred_at`, `actor_type` (`customer`/`staff`/`system`), `actor_id`. |

Indexes: `orders(restaurant_id, status, ready_at)` for the staff list,
`orders(customer_id, created_at)` for order history, and
`order_events(order_id, occurred_at)` for the timeline. An order and its first
event are inserted in one `run_batch`.

Orders hold snapshots and no foreign key to the catalog or restaurant, so a
menu import or a removed restaurant never changes or deletes an order.

## Schema fixes (`0005_schema_fixes.sql`)

- **Triggers instead of `CHECK`:**
  - `orders_check_money_insert` and `orders_check_money_update` reject a
    `subtotal`, `tax`, or `total` that is not decimal text with two fraction
    digits. They also reject a `tax_rate_percent` outside the API rule
    (`^\d{1,2}(\.\d{1,4})?$`).
  - `restaurant_ordering_check_tax_insert` and `_update` apply the same
    tax-rate rule.
  - A failed check aborts the statement with `SQLITE_CONSTRAINT_TRIGGER`.
  - Rebuilding `orders` to add `CHECK` constraints would have cascade-deleted
    `order_events`.
- **Audit columns:** `audit_events.subject_customer_id` (no foreign key) and
  `outcome` (`succeeded`/`failed`/`denied`, default `succeeded`).
- **Audit indexes:**
  - `(subject_customer_id, occurred_at, id)`
  - `(resource_type, resource_id, occurred_at, id)`
  - `(actor_id, occurred_at, id)`
- **Trigger bodies:** trigger bodies contain `BEGIN … END`. `split_sql` keeps
  each trigger in one statement, and the migration-file test allows `BEGIN`
  only inside `CREATE TRIGGER`.
- **Existing rows:** the triggers guard only new writes. Before applying
  `0005` to remote D1, query it for existing `orders` and
  `restaurant_ordering` rows that break the rules.

Customers now see hours built from `restaurant_ordering.hours_json`; the CSV
`restaurants.hours_json` text is the fallback. This change is in code only.

## Phase 1 demo seed

[`scripts/d1/seed_phase1.py`](../../../../../backend/scripts/d1/seed_phase1.py)
transforms the research draft
[`client-menu-seed-draft.json`](../../../menu/backend/database/client-menu-seed-draft.json)
into three demo stores (`7th-ave`, `w-40th`, `astoria`), the `phase1-demo-v1`
published release (9 categories, 40 priced products), and 225 store menu
entries. It is demo data for functional testing, not a client-approved
catalog. Draft-level decisions (designed-board price preference, the skipped
unpriced `fountain-drink`, sauce groups filled from the signature sauces) are
documented in the [menu backend contract](../../../menu/backend/README.md).

```powershell
python -m scripts.d1.seed_phase1 --dry-run                           # build and report only
python -m scripts.d1.seed_phase1                                     # apply pending migrations, then seed the configured D1
python -m scripts.d1.seed_phase1 --emit-sql build/phase1-seed.sql    # SQL file for wrangler
npx wrangler d1 execute crunchicks_binding --remote --file build/phase1-seed.sql
```

The seed is idempotent and scoped. It upserts the demo stores, release, and
catalog pointers (restaurant `created_at` is preserved). It replaces only the
`phase1-demo-v1` products and the demo stores' entries for that release. In
local mode the whole seed is one transaction, so a failed rerun leaves the
previous data intact. Over the remote HTTP API the statements run sequentially
and not atomically (a failed run can be repaired by rerunning), so the wrangler
`--file` path is preferred for remote seeding.

## Verification record (2026-12-13)

- `pytest` covers migrations (idempotence, tracking), foreign key and CHECK
  enforcement, SQL splitting, seed construction, a real local write (twice,
  without growth), rollback of a failed seed, emitted SQL equivalence, the
  remote HTTP adapter (request shape, bearer auth, error mapping without
  leaking the token), and the Phase 1 API against a seeded database.
- `wrangler d1 migrations apply crunchicks_binding --local` and three
  executions of the emitted seed against wrangler's local D1 engine succeeded;
  counts were 3 restaurants, 40 products, and 225 entries, with
  `price_amount = '10.89'` for `loaded-fries-combo`.
- The Docker image built, ran as uid 10001 without a `.env`, migrated and
  seeded its volume, and returned `/ready` = `ready`.
- Not verified here: the remote D1 database itself (no Cloudflare credentials
  were available). Run the remote commands above and the API in `remote` mode
  to verify it.

## Known limitations and open decisions

- The deployed API uses the Worker binding. The remote HTTP query API is
  subject to Cloudflare API rate limits and adds a network round trip per
  query; it is for development tools and scripts. Caching of published menus
  is undecided.
- Remote batches over HTTP are not atomic (see seed notes). Do not run
  multi-statement writes that must succeed together (orders, audited CMS
  changes) in `remote` mode.
- No read replicas, backups, or Time Travel restore procedure have been
  documented yet; they belong to release readiness.
- Not yet built: payment (step 3), delivery (step 4), and offers (step 5)
  tables. A server-side cart is not planned; the bag lives
  in the browser.
- The verification record above covers `0001` only. Migrations `0002`–`0012`
  are exercised by the API and database tests (`test_staff_api.py`,
  `test_customers_api.py`, `test_orders_api.py`, `test_catalog_import_api.py`,
  `test_catalog_admin_api.py`, `test_photos_api.py`, `test_ingredients_api.py`,
  `test_shared_choices_api.py`, `test_picture_maker_api.py`,
  `test_d1_database.py`). CI also applies all of them to wrangler's local D1
  engine. `0005` was
  applied with `wrangler d1 migrations apply --local`. No separate database
  verification record was written for them.
