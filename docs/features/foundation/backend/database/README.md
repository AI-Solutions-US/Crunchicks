# Cloudflare D1 Persistence

## Status and decision

Cloudflare D1 is the approved persistence provider (decided 2026-12-13). It
replaces the earlier MongoDB foundation. MongoDB never held production data,
so no data migration was performed; the D1 database starts from versioned SQL
migrations and the Phase 1 demo seed. The MongoDB adapter, collection
validators, and scripts have been removed from the backend.

D1 is SQLite-based. The schema is implemented only for Phase 1 (restaurant
discovery and published catalog reads). Later phases add their own numbered
migrations when their feature contracts are approved; the candidate shapes in
[`database-schema-draft.md`](../../../../architecture/database-schema-draft.md)
are design input, not applied tables.

## How the backend reaches D1

The FastAPI backend runs outside a Cloudflare Worker (locally, in Docker, or on
a future host), so it cannot use a Worker binding directly.
[`D1Database`](../../../../../backend/app/db/d1.py) issues the same
parameterized SQL through one of two modes, selected by `CRUNCHICKS_D1_MODE`:

| Mode | Backing store | Use |
|---|---|---|
| `local` (default) | SQLite file at `CRUNCHICKS_D1_LOCAL_PATH` (default `.data/d1-local.sqlite`), with `PRAGMA foreign_keys = ON` to match D1 | Development, Compose, and tests |
| `remote` | Cloudflare D1 HTTP query API, `POST /accounts/{account}/d1/database/{database}/query` with a bearer API token | The real D1 database `f1889adb-430e-4828-9531-61cdb1fc7435` |

Remote mode requires `CRUNCHICKS_D1_ACCOUNT_ID`, `CRUNCHICKS_D1_DATABASE_ID`,
and `CRUNCHICKS_D1_API_TOKEN` (a token with D1 edit permission). Settings
validation fails at startup if any is missing. The token is a `SecretStr` and is
never logged or returned in errors.

Every database failure (unreachable API, HTTP/auth error, SQL error, missing
table) raises `DatabaseUnavailableError`. The API maps it to
`503 service_unavailable`, and `/ready` returns `503` until the database
answers `SELECT 1`. A failure is never converted into mock or empty success.

The wrangler binding (`crunchicks_binding` in
[`backend/wrangler.jsonc`](../../../../../backend/wrangler.jsonc)) is used by
wrangler CLI commands only. The Python application does not read binding names.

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

- The remote HTTP query API is subject to Cloudflare API rate limits and adds a
  network round trip per query. It is suitable for development and low traffic.
  The production topology (for example a Worker binding or a backend near D1,
  plus caching of published menus) is an open hosting decision.
- Remote batches over HTTP are not atomic (see seed notes). Writes that need
  atomicity in later phases must use a D1-supported atomic mechanism and be
  designed with the Backend Agent.
- No read replicas, backups, or Time Travel restore procedure have been
  documented yet; they belong to release readiness (Phase 7).
- Deferred to their phases: identity/session, cart, order/payment,
  offers/rewards, and audit tables.
