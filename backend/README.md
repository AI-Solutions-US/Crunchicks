# Backend

## Status

In place: FastAPI app
lifecycle, Cloudflare D1 persistence, liveness/readiness endpoints, the
versioned `/api/v1` mount point, a shared error contract, request IDs,
logging, CORS configuration, versioned SQL migrations, Docker packaging,
local Compose, restaurant discovery, and published store menus with product
detail. The catalog is a demo seed from client menu images, not a
client-approved catalog. Build-order steps 1 and 2 are also in place: customer
accounts, CMS staff sign-in with CSV import and ordering settings, and pickup
orders with tracking (migrations `0002`–`0004`). Step 7 is done: admins add,
edit, and hide single restaurants and products and change prices
(`app/features/catalog_admin/`, see
[`../docs/features/cms/backend/catalog-editing.md`](../docs/features/cms/backend/catalog-editing.md)).
Since then the CMS also gained product options, photos, the Food Studio, shared
choices, AI pictures, rewards and points, staff accounts, the activity log, and earlier menus
(migrations `0006`–`0012`); see
[`../docs/features/cms/backend/README.md`](../docs/features/cms/backend/README.md).
Migration `0005` adds checks on order money and tax rates and audit columns.
Payment, delivery, offers, and using reward points remain unimplemented and require
approved feature contracts.

Stack: Python, FastAPI, Pydantic v2, Pydantic Settings, HTTPX, Pytest, and
Uvicorn. Persistence is Cloudflare D1 (SQLite-based), reached through
[`app/db/d1.py`](app/db/d1.py) in one of three modes:

- `local` (default): a SQLite file that receives the same migrations as D1.
  Used for development, Compose, and tests.
- `remote`: the real D1 database through the Cloudflare D1 HTTP query API.
- `binding`: the native D1 binding, used by the deployed Cloudflare Worker. It
  is not a `CRUNCHICKS_D1_MODE` value; `worker.py` selects it.

Feature-owned repository ports keep services independent of SQL. D1 replaced
the earlier MongoDB foundation on 2026-12-13. MongoDB held no production data,
so nothing was migrated. See
[`../docs/features/foundation/backend/database/README.md`](../docs/features/foundation/backend/database/README.md)
for the schema, migration, and seed rules, and
[`../docs/features/foundation/backend/README.md`](../docs/features/foundation/backend/README.md)
for API, error, request-ID, CORS, repository-port, and test conventions.

Day-to-day steps (setup, migrations, seeding, remote D1) are in
[`../docs/development-workflow.md`](../docs/development-workflow.md).

## Configuration

Configuration is loaded from environment variables prefixed with
`CRUNCHICKS_` and an optional local `.env` (copy `.env.example`).

| Variable | Default | Purpose |
|---|---|---|
| `CRUNCHICKS_D1_MODE` | `local` | `local` (SQLite file) or `remote` (Cloudflare D1 HTTP API). |
| `CRUNCHICKS_D1_LOCAL_PATH` | `.data/d1-local.sqlite` | SQLite file for local mode; created on first connect. |
| `CRUNCHICKS_D1_ACCOUNT_ID` | — | Cloudflare account ID (remote mode). |
| `CRUNCHICKS_D1_DATABASE_ID` | — | D1 database UUID, matching `wrangler.jsonc` (remote mode). |
| `CRUNCHICKS_D1_API_TOKEN` | — | API token with D1 edit permission (remote mode). Secret. |
| `CRUNCHICKS_D1_TIMEOUT_SECONDS` | `10` | HTTP timeout for remote mode. |
| `CRUNCHICKS_ORDERING_ENABLED` | `false` | Master switch for placing orders; keep it off until payment exists. |
| `CRUNCHICKS_PICTURES_PER_DAY` | `60` | How many AI pictures all staff together may ask for in one day (UTC). |
| `CRUNCHICKS_SESSION_COOKIE_SECURE` | `true` | HTTPS-only CMS session cookie. Turn off only to test on `http://localhost` in Safari. |
| `CRUNCHICKS_CORS_ORIGINS` | `[]` | JSON array of explicit trusted browser origins. |
| `CRUNCHICKS_CORS_ALLOW_CREDENTIALS` | `false` | Whether cross-origin credentials are allowed. |
| `CRUNCHICKS_LOG_LEVEL` | `INFO` | `DEBUG`, `INFO`, `WARNING`, `ERROR`, or `CRITICAL`. |

Remote mode refuses to start without the account ID, database ID, and token.
Keep only placeholders in `.env.example`; never commit a populated `.env` or
an API token. Wildcard CORS origins are rejected when credentials are enabled.

## API conventions

- Application endpoints use the `/api/v1` prefix through
  `app/api/v1/router.py`; feature routers attach to `api_router`.
- `/health` (liveness) and `/ready` (D1 `SELECT 1`) are infrastructure
  endpoints at the root.
- OpenAPI is generated at `/openapi.json`; interactive docs are at `/docs`.
- Handled errors use the shared envelope
  `{"error": {"code", "message", "requestId", "details"}}`. Unexpected
  exceptions return `internal_error` without internal details. Database
  failures return `503 service_unavailable`.
- A safe incoming `X-Request-ID` is propagated; otherwise one is generated.
- CORS allows only the explicitly configured origins.

### Public restaurant and menu endpoints

The account, order, and CMS endpoints are in `/docs` and in their feature
documents: [accounts](../docs/features/login-signup/backend/accounts.md),
[orders](../docs/features/checkout/backend/orders.md), and
[CMS](../docs/features/cms/backend/README.md).

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/v1/restaurants` | Bounded restaurant search/list with optional text, fulfillment mode, and latitude/longitude filters. |
| `GET` | `/api/v1/restaurants/{restaurant_id}` | Public restaurant summary. |
| `GET` | `/api/v1/restaurants/{restaurant_id}/menu` | Published menu sections for the restaurant's active catalog release. |
| `GET` | `/api/v1/restaurants/{restaurant_id}/menu/products/{product_id}` | Product detail with variants, store prices, and modifier groups. |
| `POST` | `/api/v1/restaurants/{restaurant_id}/menu/products/{product_id}/configuration-check` | Structural check of a variant + modifier selection (no pricing). |

Responses use camelCase names. Money is an exact decimal string plus an
explicit currency, for example `{"amount":"10.89","currency":"USD"}`. Contracts
are in [`../docs/features/restaurants/backend/README.md`](../docs/features/restaurants/backend/README.md)
and [`../docs/features/menu/backend/README.md`](../docs/features/menu/backend/README.md).

## Local setup (no Docker)

From this directory:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
if (-not (Test-Path .env)) { Copy-Item .env.example .env }

python -m scripts.d1.migrate          # create the local D1 schema
python -m scripts.d1.seed_phase1      # load the Phase 1 demo data
uvicorn app.main:app --reload         # http://127.0.0.1:8000/docs
```

The application never applies migrations or seeds data on startup. Until the
migration has run, `/ready` succeeds (the file opens) but feature endpoints
return `503`. Delete `.data/d1-local.sqlite` to start over.

## Local Docker Compose

```powershell
docker compose up --build -d
docker compose exec backend python -m scripts.d1.migrate
docker compose exec backend python -m scripts.d1.seed_phase1
docker compose down
```

The API is at `http://localhost:8000`. The local D1 file lives on the `d1-data`
named volume; the menu seed draft is mounted read-only at `/seed`. Ports bind to
`127.0.0.1`. The image runs as a non-root user, and `.dockerignore` excludes
`.env`, `.data/`, and `.wrangler/`.

## Remote Cloudflare D1

The database `261ec49b-95fd-416d-a4f6-7ab5f3d86d06` is declared in
[`wrangler.jsonc`](wrangler.jsonc) with binding `crunchicks_binding` and
`migrations_dir: "migrations"`. Wrangler is a dev dependency (`npm install`).

```powershell
npx wrangler login
npx wrangler d1 migrations apply crunchicks_binding --remote
python -m scripts.d1.seed_phase1 --emit-sql build/phase1-seed.sql
npx wrangler d1 execute crunchicks_binding --remote --file build/phase1-seed.sql
```

To run the API against remote D1, set `CRUNCHICKS_D1_MODE=remote` plus the
account ID, database ID, and API token in `.env`. With those set,
`python -m scripts.d1.migrate` and `python -m scripts.d1.seed_phase1` also work
over HTTP. Remote HTTP batches are not atomic, which is why the wrangler path
is preferred for remote writes. To rehearse against wrangler's local D1 engine
without credentials, replace `--remote` with `--local`.

## Migrations

- SQL files in `migrations/` named `NNNN_description.sql`; one source for
  wrangler and `scripts.d1.migrate`, tracked in the `d1_migrations` table.
- Explicit and immutable once applied; add a new file for changes. No
  `BEGIN`/`COMMIT` inside migration files.

## Phase 1 demo seed

`scripts/d1/seed_phase1.py` builds 3 demo stores, the published
`phase1-demo-v1` release (9 categories, 40 priced products), and 225 store menu
entries from `docs/features/menu/backend/database/client-menu-seed-draft.json`.
It is idempotent and touches only the demo release and stores. Options:
`--dry-run`, `--emit-sql PATH`, `--file PATH`. The draft's designed-board price
wins where the draft records a price conflict, and the unpriced
`fountain-drink` is skipped. This is demo data, not an approved catalog.

## Cloudflare Worker

The API is deployed as the Python Worker `crunchicks-api`. `worker.py` is the
entry point, `wrangler.jsonc` the configuration. It has no public address: the
frontend Worker proxies `/api/v1/*` to it through a service binding.

It is deployed together with the frontend by
[`../scripts/deploy-cloudflare.sh`](../scripts/deploy-cloudflare.sh); see
"Deploying to Cloudflare" in [`../frontend/README.md`](../frontend/README.md).

Run it locally in the Workers runtime (needs [uv](https://docs.astral.sh/uv/)
and Node.js 22.19+):

```bash
npm ci
npx wrangler d1 migrations apply crunchicks_binding --local
python -m scripts.d1.seed_phase1 --emit-sql build/phase1-seed.sql
npx wrangler d1 execute crunchicks_binding --local --file build/phase1-seed.sql
uv run --no-project --with workers-py==1.17.10 pywrangler dev   # :8787
```

- `[project] dependencies` in `pyproject.toml` is what gets bundled. Keep it
  minimal: the bundle is about 2.4 MiB compressed and the Workers Free limit is
  3 MiB. Server-only packages go in the `server` extra.
- The runtime is Pyodide. It has no OpenSSL, so `hashlib.pbkdf2_hmac` and
  `hashlib.scrypt` do not exist there.

## Tests

```powershell
python -m pytest
```

Tests cover settings validation, the D1 adapter in both modes (remote via a
mocked HTTP transport), migrations, schema constraints, the seed
(construction, real writes, idempotence, rollback, emitted SQL), health and
readiness, the error envelope, request IDs, CORS, OpenAPI, service behavior
with fake repositories, and the Phase 1 API end to end against a seeded local
D1. Accounts, orders, and every CMS feature have their own API tests. No test
requires Cloudflare access. Tests that need real remote D1 must use
the `integration` marker and an isolated database.

## Target responsibilities

The backend owns domain rules, persistence, authentication and authorization,
catalog/pricing/availability, cart validation and totals, order placement,
payment orchestration, rewards, tracking, and CMS writes. Integrations with
external providers must be isolated behind backend adapters. The frontend must
not contain provider credentials or make privileged decisions.
