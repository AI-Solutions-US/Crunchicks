# Crunchicks Frontend

The customer storefront and CMS frontend use Next.js App Router, React,
TypeScript, and Tailwind CSS. Current pages are frontend demos backed by mock
services. The integration target is the FastAPI backend described in
[`../docs/architecture/system-integration.md`](../docs/architecture/system-integration.md).

## Local development

```powershell
npm install
npm run dev
```

From `frontend/`, the app is available at `http://localhost:3000`. Run
`npm run lint` and `npm run build` before submitting frontend changes.

The frontend runs from mock fixtures by default. The FastAPI foundation can be
started locally with Docker Compose, but feature APIs and their contracts are
not implemented yet. Backend startup and verification are documented in
[`../backend/README.md`](../backend/README.md) and
[`../docs/features/foundation/backend/README.md`](../docs/features/foundation/backend/README.md).

## Environment configuration

Copy [`.env.example`](./.env.example) to `.env.local` when overriding local
settings. Never commit a real `.env` file or place a secret in a
`NEXT_PUBLIC_*` variable.

| Variable | Values | Default | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | absolute `http(s)` origin, or a path beginning with `/` | unset | Public API origin used by the shared adapter. |
| `NEXT_PUBLIC_DATA_SOURCE` | `mock` or `api` | `mock` | Selects explicit demo fixtures or API-backed services. |

`mock` mode is the current local default. `api` mode requires approved feature
contracts and adapters; mock data is never used as a silent fallback.

### Running Phase 1 in API mode

Phase 1 restaurant discovery/selection, menu browsing, and product
customization read from the backend in `api` mode. Start the backend and seed
the demo data as described in [`../backend/README.md`](../backend/README.md)
and [`../docs/features/menu/backend/README.md`](../docs/features/menu/backend/README.md).
The store locator calls the API from the browser, so the backend must allow
the frontend origin, for example `CRUNCHICKS_CORS_ORIGINS=["http://localhost:3000"]`
(open the app on that exact origin). Then, from `frontend/`:

```powershell
$env:NEXT_PUBLIC_DATA_SOURCE = "api"
$env:NEXT_PUBLIC_API_BASE_URL = "/"   # proxied to API_ORIGIN, default http://127.0.0.1:8000
npm run dev
```

`NEXT_PUBLIC_*` values are inlined at build time, so rebuild after changing
them. The build does not contact the API.

Exercise the flow:

1. `/menu` with no restaurant selected shows "Choose a restaurant to see its
   menu" (no default store is assumed).
2. `/store-locator`: search by restaurant name, street, city, or ZIP (for
   example `7th`, `Astoria`, `10001`), or use the target button to list all
   restaurants for the pickup/delivery mode. No distances are shown because no
   geocoder or device location is used.
3. Pick a restaurant. This sets the `crunchicks_restaurant_id` cookie and
   returns to the callback URL; the menu, sections, and product pickers then
   load that restaurant's published menu. Demo IDs: `7th-ave`, `w-40th`,
   `astoria`.
4. Open a product, choose a variant/modifiers, and add it to the local bag.

Expected non-success states: an unknown or deleted restaurant ID in the cookie
shows the choose-restaurant state; a restaurant without a published menu
shows "No menu is available for this restaurant yet"; a missing product shows
"Item not found"; an unavailable product cannot be added; backend/network
failures show the shared error page. Offers, rewards, checkout, CMS, and
tracking still raise `DataSourceNotConfiguredError` in `api` mode. See
[`../docs/features/foundation/frontend/README.md`](../docs/features/foundation/frontend/README.md)
for the adapter and loading/error foundation.

## Deploying to Cloudflare

Two Workers are deployed from this repository:

| Worker | Source | Address |
|---|---|---|
| `crunchicks` | `frontend/`, through [`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare) | Public (`workers.dev`) |
| `crunchicks-api` | `backend/`, FastAPI as a Python Worker on D1 | None; reached through the `API` service binding |

The browser only talks to `crunchicks`. Its route handler
(`app/api/v1/[...path]/route.ts`) proxies `/api/v1/*` to the API.

Only `crunchicks` is connected to Workers Builds. Its deploy command deploys
everything in order: D1 migrations, demo data (only when the database is empty),
the API, then the frontend.

Settings (Worker `crunchicks` → Settings → Build):

| Setting | Value |
|---|---|
| Production branch | `develop` |
| Root directory | `frontend` |
| Build command | `npm run cf:build` |
| Deploy command | `npm run cf:deploy` |
| Preview (non-production branch) command | `npm run cf:upload` |
| API token | Must also have **Account → D1 → Edit**; the token Cloudflare creates does not include it |

- Previews use the **live** API and database, and fail until `crunchicks-api`
  has been deployed once from `develop`.
- `cf:build` defaults to API data. Override it with the build variables
  `NEXT_PUBLIC_DATA_SOURCE` and `NEXT_PUBLIC_API_BASE_URL`. They are inlined at
  build time, so rebuild after changing them.
- Wrangler needs Node.js 22.19 or newer. `.node-version` pins it for builds.
- `npm run cf:preview` runs this Worker locally. Start the API first (see
  [`../backend/README.md`](../backend/README.md)); Wrangler connects them. The
  `cf:*` scripts need a POSIX shell, so use WSL on Windows.

Known limits: keep Next.js Cache Components (`cacheComponents` in
`next.config.ts`) off. OpenNext does not fully support it: pages rendered on
request could hang on Workers and answer HTTP 500
([opennextjs-cloudflare#1518](https://github.com/opennextjs/opennextjs-cloudflare/issues/1518)).
`next dev` and `next build` do not show this, so load the menu and product
pages repeatedly with `cf:preview` after upgrading Next.js or OpenNext. The
page cache is read-only; move to the R2 cache before adding revalidation.

## Architecture

- Route files stay in `app/`; feature logic and data access live in
  `src/features/`.
- UI components do not call HTTP endpoints directly. Feature services use the
  shared API adapter (`src/lib/api/client.ts`) and typed contracts.
- Mock fixtures remain separate from production API services through
  `src/lib/api/dataSource.ts`. Mocks may be used for tests or explicitly
  selected demo states, but API failures must be visible rather than silently
  replaced by mock success responses.
- `app/loading.tsx` and `app/error.tsx` provide the foundation loading and
  error surfaces; feature containers add contract-specific states as APIs
  arrive.
- Never put secrets, private credentials, payment keys, or authorization
  decisions in browser code. Never submit raw card data to the application API.

Read [`AGENTS.md`](./AGENTS.md) and the relevant
[`../docs/features/`](../docs/features/) documentation before implementation.
