# Development Workflow

How to set up, run, change, and ship the Crunchicks platform day to day:
the FastAPI backend on Cloudflare D1 and the Next.js frontend. Schema rules,
table definitions, and integrity constraints are canonical in the
[D1 persistence README](./features/foundation/backend/database/README.md);
API conventions are in the
[backend foundation README](./features/foundation/backend/README.md).

## 1. What lives where

All paths are under `backend/` unless noted.

| Path | Committed | Purpose |
|---|---|---|
| `migrations/NNNN_*.sql` | Yes | The schema. The only place tables are created or changed. |
| `scripts/d1/migrate.py` | Yes | Applies pending migrations to the configured database. |
| `scripts/d1/seed_phase1.py` | Yes | Loads the Phase 1 demo catalog from `docs/features/menu/backend/database/client-menu-seed-draft.json`. |
| `wrangler.jsonc` | Yes | Points wrangler at the real D1 database and the `migrations/` folder. |
| `.env.example` | Yes | Template for backend settings. |
| `.env` | **No** | Your backend settings: D1 mode and, for remote mode, Cloudflare credentials. |
| `.data/d1-local.sqlite` | **No** | Your local development database. Generated; safe to delete. |
| `.wrangler/` | **No** | Wrangler's local D1 engine state (rehearsals only). Safe to delete. |
| `build/` | **No** | Generated SQL files (`--emit-sql`). Safe to delete. |
| `frontend/.env.local` | **No** | Frontend settings: `mock` or `api` data source and the API URL. |

Anything not committed can be rebuilt from `migrations/` plus the seed.

## 2. The three databases

| Database | Used for | Selected by |
|---|---|---|
| **Local file** `.data/d1-local.sqlite` | Daily development. Tests use throwaway copies. | `CRUNCHICKS_D1_MODE=local` (default) |
| **Wrangler local** `.wrangler/` | Optional rehearsal on Cloudflare's real D1 engine before touching remote. No login needed. | `npx wrangler ... --local` |
| **Remote D1** `261ec49b-95fd-416d-a4f6-7ab5f3d86d06` | The real database. Only receives changes already proven locally. | `npx wrangler ... --remote`, or `CRUNCHICKS_D1_MODE=remote` |

The local file is plain SQLite running the same SQL as D1, so behavior matches
apart from production limits and network latency.

## 3. One-time setup

Prerequisites: Python 3.12+, Node.js, and Docker (optional).

Backend (PowerShell, from `backend/`):

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
npm install                                   # installs wrangler
Copy-Item .env.example .env                   # defaults to local mode
python -m scripts.d1.migrate                  # creates .data/d1-local.sqlite
python -m scripts.d1.seed_phase1              # loads the demo catalog
python -m pytest                              # should pass
```

Frontend (from `frontend/`):

```powershell
npm install
Copy-Item .env.example .env.local
```

Set `NEXT_PUBLIC_DATA_SOURCE=api` and `NEXT_PUBLIC_API_BASE_URL=/` in
`.env.local` to use the backend. With `/`, the frontend forwards `/api/v1` to
`API_ORIGIN` (default `http://127.0.0.1:8000`, the local or Compose backend).
Do not point the browser straight at `http://127.0.0.1:8000`: sign-in and
every other write are then cross-origin, and the API rejects them with `403`. Keep `mock` to use the built-in fixtures. `NEXT_PUBLIC_*` values are
baked in at build time, so restart `npm run dev` (or rebuild) after changing
them.

## 4. Daily loop

```powershell
# terminal 1 — backend/
.\.venv\Scripts\Activate.ps1
python -m scripts.d1.migrate                  # no-op unless someone added a migration
uvicorn app.main:app --reload                 # http://127.0.0.1:8000/docs

# terminal 2 — frontend/
npm run dev                                   # open http://localhost:3000
```

- Open the app at `http://localhost:3000`, not `127.0.0.1:3000`. The backend's
  CORS list (`CRUNCHICKS_CORS_ORIGINS`) allows `localhost:3000` only.
- After pulling changes, run `python -m scripts.d1.migrate` again.
- Before committing, run `python -m pytest` in `backend/`, and
  `npm test`, `npm run lint`, and `npm run build` in `frontend/`.

Reset the local database at any time:

```powershell
Remove-Item .data\d1-local.sqlite
python -m scripts.d1.migrate
python -m scripts.d1.seed_phase1
```

### Docker alternative

From `backend/`. The database lives on the `d1-data` volume:

```powershell
docker compose up --build -d
docker compose exec backend python -m scripts.d1.migrate
docker compose exec backend python -m scripts.d1.seed_phase1
docker compose down                           # add -v to also delete the database volume
```

Compose and a host `uvicorn` both use port 8000; run one at a time.

## 5. Building a feature that needs new tables

Follow this order for every new feature; payment (build step 3) is used as the
example. Agent roles are defined in `.opencode/agents/` and `.github/agents/`.

1. **Contract.** The Backend Agent writes or updates
   `docs/features/<feature>/backend/README.md` (endpoints, request/response,
   errors, rules). Open business decisions are recorded, not invented.
2. **Data design.** The Database Agent designs the tables in
   `docs/features/<feature>/backend/database/`, using the applied ER diagram,
   planned tables, and known gaps in
   [`architecture/database-schema-draft.md`](./architecture/database-schema-draft.md)
   as input. Only tables the contract needs are added. Update that diagram in
   the same change as the migration.
3. **Migration.** Add the next numbered file, for example
   `backend/migrations/0006_payments.sql`:
   - Use the name pattern `NNNN_lowercase_words.sql`.
   - Do not write `BEGIN`/`COMMIT`; D1 rejects them.
   - Prefer `CREATE TABLE IF NOT EXISTS`, foreign keys with an explicit
     `ON DELETE`, `CHECK` constraints, and `json_valid(...)` on JSON columns.
   - **Never edit a migration that has been applied anywhere.** To change an
     existing table, add another file (`0007_...` with `ALTER TABLE`, or create
     a new table, copy the data, and rename).
4. **Apply and rehearse locally:**
   ```powershell
   python -m scripts.d1.migrate --status
   python -m scripts.d1.migrate
   npx wrangler d1 migrations apply crunchicks_binding --local   # optional D1-engine check
   ```
5. **Backend code** in `backend/app/features/<feature>/`:
   `ports.py` (repository protocol) → `repository.py` (SQL with `?`
   placeholders only, mapping rows to records) → `service.py` (rules) →
   `schemas.py` and `router.py` (HTTP). Register the router in
   `app/api/v1/router.py`.
6. **Tests.** Service tests use fake repositories. Database and API tests use
   a temporary local database (see `tests/test_phase1_d1_api.py` for the
   pattern). Cover success, validation, not-found, authorization, and `503`.
7. **Frontend.** The Frontend Agent adds an `api` branch to the feature's
   service with typed API types and mappers. The `mock` branch stays, and API
   failures never fall back to mock data.
8. **Docs.** Update the feature's frontend, backend, and database READMEs, and
   the phase status in [`implementation-plan.md`](./implementation-plan.md).
9. **Ship to remote D1** (section 7).

## 6. Changing seed and demo data

- The Research Agent edits the draft JSON in
  `docs/features/menu/backend/database/` (data only; field names change only
  with the Backend Agent).
- Rerun `python -m scripts.d1.seed_phase1`. It replaces the demo release and
  the demo stores' rows, so reruns never duplicate data.
- `python -m scripts.d1.seed_phase1 --dry-run` reports counts and skipped
  items without writing anything.
- The seed is demo data. Approved client catalog data will be managed through
  the CMS (Phase 3), not this script.

## 7. Shipping to remote D1

One-time: `npx wrangler login` with the Cloudflare account that owns the
database.

```powershell
# from backend/
npx wrangler d1 migrations list crunchicks_binding --remote     # what's pending
npx wrangler d1 migrations apply crunchicks_binding --remote    # apply schema

# demo data, only if wanted on remote
python -m scripts.d1.seed_phase1 --emit-sql build/phase1-seed.sql
npx wrangler d1 execute crunchicks_binding --remote --file build/phase1-seed.sql
```

Wrangler and `scripts.d1.migrate` share the `d1_migrations` tracking table, so
a migration applied by either tool is never applied twice.

Run the API against remote D1 by setting this in `backend/.env`:

```dotenv
CRUNCHICKS_D1_MODE=remote
CRUNCHICKS_D1_ACCOUNT_ID=<your Cloudflare account ID>
CRUNCHICKS_D1_DATABASE_ID=261ec49b-95fd-416d-a4f6-7ab5f3d86d06
CRUNCHICKS_D1_API_TOKEN=<API token with D1 Edit permission>
```

Switch back to `CRUNCHICKS_D1_MODE=local` for normal development. Remote mode
makes one HTTP call per query and is subject to Cloudflare API rate limits.

## 8. Rules

- Tables change only through new numbered migration files. The app never
  creates tables on startup.
- SQL uses `?` placeholders only; never build SQL from request values.
- No destructive SQL (`DROP`, `DELETE` without a scoped `WHERE`, table
  rebuilds) on remote D1 without the project owner's explicit approval.
- Never commit `.env`, `.data/`, `.wrangler/`, `build/`, or API tokens.
- Mock mode must keep working. API mode must never show mock data when the
  API fails.

## 9. Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Feature endpoints return `503`, but `/ready` is fine | Migrations are not applied: run `python -m scripts.d1.migrate`. |
| Menu is empty (`releaseId: null`) | The seed has not been run: run `python -m scripts.d1.seed_phase1`. |
| `/ready` returns `503` in remote mode | Wrong or missing account ID, database ID, or token, or no network. |
| Startup fails with "Remote D1 mode requires …" | Remote mode is set without all three Cloudflare settings. |
| Store search fails in the browser (CORS error) | Open `http://localhost:3000`, and check that `CRUNCHICKS_CORS_ORIGINS` includes it. |
| CMS sign-in, account sign-in, or a save returns `403` (`cross_site_request`) | The browser calls the API on another origin, and writes must be same-origin. Set `NEXT_PUBLIC_API_BASE_URL=/` and restart `npm run dev`: the frontend then proxies `/api/v1` to `API_ORIGIN` (default `http://127.0.0.1:8000`). |
| `/menu` says "Choose a restaurant" | No store selected yet (cookie `crunchicks_restaurant_id`); pick one in `/store-locator`. |
| Frontend still shows mock data | `NEXT_PUBLIC_DATA_SOURCE` is not `api`, or the dev server was not restarted after changing it. |
| Port 8000 already in use | A Compose container or another `uvicorn` is running; stop one. |
| A migration failed halfway on remote | Do not edit the applied file. Check `wrangler d1 migrations list`, fix the cause, and add a corrective migration if needed. |
