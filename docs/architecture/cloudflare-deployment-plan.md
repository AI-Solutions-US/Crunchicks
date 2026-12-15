# Cloudflare Deployment Plan

Status: **proposal** (2026-12-14). Resolves the "Hosting topology, API origins,
domain names, secret management" item in
[`system-integration.md`](./system-integration.md#decisions-still-required)
once approved.

## Goals and constraints

| Constraint | Source |
|---|---|
| Frontend, backend and database all run on Cloudflare | Project owner |
| Continuous deployment from the `develop` branch | Project owner |
| No custom domain yet; the app is reached through a Cloudflare-provided address | Project owner |
| Lowest possible cost, free tier preferred; Workers Paid ($5/month) approved 2026-12-15 | Project owner |
| Read-heavy traffic (menu, restaurants, offers browsed far more than written) | Project owner |
| Security controls across edge, app, data and pipeline | Project owner |
| FastAPI backend, D1 database, Next.js 16 frontend | Current code (PR #2) |

Cloudflare does not hand out a dedicated IP per app. Without a domain, the
address is the `workers.dev` subdomain:
`https://<worker-name>.<account-subdomain>.workers.dev`.

## Target architecture

```text
Browser
  │  HTTPS  https://crunchicks-web.<account>.workers.dev
  ▼
┌──────────────────────────────────────────────────────────────┐
│ Worker: crunchicks-web  (Next.js 16 via @opennextjs/cloudflare)│
│  • Static assets (JS/CSS/images)  → Workers Static Assets      │
│  • SSR / PPR pages                → OpenNext incremental cache │
│  • /api/*                         → proxied over service binding
└───────────────┬──────────────────────────────────────────────┘
                │ Service binding (in-process, no public hop)
                ▼
┌──────────────────────────────────────────────────────────────┐
│ Worker: crunchicks-api  (FastAPI as a Python Worker)          │
│  • workers_dev = false  → not reachable from the internet      │
│  • Rate limiting binding, request validation (Pydantic)        │
└───────┬──────────────────────┬───────────────────────────────┘
        │ D1 binding           │ KV binding
        ▼                      ▼
   D1: crunchicks-<env>    KV: read cache (menu/restaurant payloads)
                           R2: menu/CMS images, ISR cache, DB exports
```

Key decisions:

1. **Two Workers, one public origin.** Only `crunchicks-web` is public. The
   API sits behind a [service binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/),
   so the browser only ever talks to one origin. That removes CORS, keeps future
   session cookies first-party and hides the API from direct scanning.
   Path-based Worker routes need a zone (domain), so on `workers.dev` the Next.js
   app forwards `/api/*` itself (a route handler that calls
   `env.API.fetch(request)`).
2. **Backend runs as a Python Worker.** Python Workers support FastAPI through
   a built-in ASGI adapter and use native D1 bindings. Alternatives considered:
   - *Cloudflare Containers* running the existing Docker image: no code changes,
     but needs the paid plan, bills per running instance and still reaches D1
     through the HTTP API with a long-lived token. Kept as the fallback if the
     Python Worker spike fails.
   - *Rewrite in TypeScript (Hono)*: lowest CPU per request and one language,
     but throws away the Phase 1 backend and its 82 tests. Not recommended now.
3. **D1 access through the binding.** Add a third mode, `binding`, to
   `backend/app/db/d1.py` next to `local` (SQLite, tests) and `remote` (HTTP
   API, scripts). Repositories keep depending on `D1Database`, so features stay
   untouched. Production then needs **no D1 API token**.
4. **Frontend through OpenNext.** `@opennextjs/cloudflare` is the supported
   way to run Next.js on Workers. The build uses Partial Prerendering
   (`/menu/*`, `/store-locator`), which must be checked on the adapter during
   the spike.

## Cost

### What the free plan gives (Workers Free, per account)

| Product | Free allowance | Notes for this app |
|---|---|---|
| Workers requests | 100,000 / day | Shared across both Workers. Static asset requests are not billed. |
| Workers CPU | 10 ms / invocation | Waiting on D1/KV/fetch does not count. |
| Worker size | 3 MiB compressed | Paid: 10 MiB. |
| D1 | 5M rows read / day, 100k rows written / day, 5 GB | Rows *scanned* are billed, not rows returned. Queries fail until the daily reset when exceeded. |
| KV | 100k reads / day, 1k writes / day, 1 GB | Writes only on CMS publish, so the write limit fits. |
| R2 | 10 GB storage, zero egress fees | Ops quotas apply. |
| Zero Trust (Access) | Up to 50 users | Used to keep pre-launch environments private. |
| Turnstile, Web Analytics, DDoS protection | Free | |

Paid plan (Workers Paid, **US$5/month per account**) raises this to 10M
requests and 30M CPU-ms per month, 25B D1 rows read and 50M rows written per
month, 10 MiB Workers, and long CPU limits. It covers every Worker, D1
database and KV namespace in the account.

### Realistic assessment

| Item | Free plan risk |
|---|---|
| Next.js SSR inside 10 ms CPU | **High.** React server rendering often goes above 10 ms. |
| Next.js bundle within 3 MiB compressed | **Medium.** Must be measured; heavy server libraries push past it. |
| FastAPI Python Worker inside 10 ms CPU | **Medium–high.** Pydantic validation and serialization of a full menu cost CPU. |
| D1/KV/R2 quotas for a dev environment | Low. |

**Recommendation:**

- **Phase A (now, $0):** deploy the `dev` environment on the free plan and
  measure CPU time, bundle size and D1 rows read per request.
- **Phase B (before any real users): Workers Paid, $5/month**, the realistic
  minimum for production. Everything in this plan fits inside its included
  usage at small-restaurant traffic, so the expected bill is a flat $5/month.
- **Domain: ~US$10/year** through Cloudflare Registrar (at-cost pricing). This
  is the cheapest way to unlock zone-level security (see [Security](#security)).
  Strongly recommended before public launch.
- **Avoid until needed:** Containers, Cloudflare Images paid transformations,
  Advanced Rate Limiting, Argo, Load Balancing, Workers Logpush.

## Read-heavy design

Most traffic is browsing: restaurants, menus, product details, offers. Each
cache layer below keeps requests away from the next, more expensive one.

| Layer | Serves | Mechanism | Invalidation |
|---|---|---|---|
| 1. Static assets | JS, CSS, fonts, bundled images | Workers Static Assets (not billed per request) | New deploy |
| 2. Rendered pages | Menu, section, product, store pages | Next.js ISR / PPR with OpenNext incremental cache in R2 (or KV) and tag cache in D1 | `revalidateTag("menu:<restaurantId>")` on CMS publish |
| 3. API payloads | `/api/v1/restaurants/*`, `/api/v1/menu/*` | KV cache-aside keyed by `menu:<restaurantId>:<menuVersion>` | Bump `menuVersion` on CMS publish |
| 4. Database | Cache misses and writes | D1 with indexes matching every query's `WHERE`/`ORDER BY` | n/a |

Rules:

- **Bounded staleness by design.** Menus and restaurant profiles change only
  through the CMS, so caching aggressively is safe as long as publish triggers
  invalidation. Cart, checkout, orders and anything user-specific are **never**
  cached.
- **Watch rows read.** D1 bills rows scanned. Check each query with
  `EXPLAIN QUERY PLAN` and the `meta.rows_read` value D1 returns. A missing
  index on a menu query multiplies rows read by catalog size.
- **Avoid N+1 queries** in the menu service. Load a menu in a fixed number of
  queries, then assemble it in Python.
- **D1 read replication** (no extra charge) plus the Sessions API can serve
  reads closer to users when traffic becomes global. Not needed at launch.
- **HTTP caching headers.** Send `Cache-Control` on public GET responses now;
  edge CDN caching takes effect fully once a custom domain exists.
- **Location hint for free.** Use `request.cf` (approximate city/lat/long from
  Cloudflare) to pre-sort the store locator, before asking the browser for
  geolocation.

## Environments

| Environment | Git source | Workers | D1 | Access |
|---|---|---|---|---|
| `local` | working tree | `next dev`, `uvicorn` / `wrangler dev` | SQLite file (`CRUNCHICKS_D1_MODE=local`) | n/a |
| `dev` | `develop` (auto-deploy) | `crunchicks-web-dev`, `crunchicks-api-dev` | `crunchicks-dev` | Cloudflare Access: team only |
| `preview` | pull requests (optional) | Preview URLs from `wrangler versions upload` | `crunchicks-dev` (read-only use) | Cloudflare Access |
| `production` | `production` branch (later) | `crunchicks-web`, `crunchicks-api` | `crunchicks-prod` | Public after launch |

- Each environment has its **own D1 database**. Tests and previews never
  touch production data.
- Use Wrangler `env.<name>` sections so one `wrangler.jsonc` per Worker
  describes all environments.
- The existing database in `backend/wrangler.jsonc`
  (`f1889adb-…`) is assumed to become `crunchicks-dev`. Confirm.

## CI/CD

GitHub Actions is recommended over Cloudflare Workers Builds because the
pipeline has to run Python tests and D1 migrations in order before deploying
two Workers. The repository is private, so Actions minutes come out of the
GitHub plan's free allowance (2,000 min/month on GitHub Free).

### `ci.yml`: every pull request to `develop`

1. Backend: install `.[dev]`, run `pytest`.
2. Backend: apply migrations to a throwaway local D1
   (`wrangler d1 migrations apply --local`) to catch SQL that SQLite accepts
   but D1 rejects.
3. Frontend: `npm ci`, `npm run lint`, `npm run build`, OpenNext build, then
   fail if the compressed Worker exceeds the plan limit.
4. Dependency audit: `npm audit --omit=dev` and `pip-audit`.

### `deploy-dev.yml`: every push to `develop`

```text
checkout → run CI steps
  → wrangler d1 migrations apply crunchicks-dev --remote --env dev
  → wrangler deploy (crunchicks-api, --env dev)
  → wrangler deploy (crunchicks-web, --env dev)
  → smoke test: GET /api/health and GET / through Access service token
```

- `concurrency: deploy-dev` so two pushes never deploy at the same time.
- GitHub Environment `dev` holds the secrets `CLOUDFLARE_API_TOKEN` and
  `CLOUDFLARE_ACCOUNT_ID`.
- **Order matters.** Migrations run before the new code, so every migration
  must be backward compatible with the previous release (expand, then
  contract in a later release).
- **Rollback:** `wrangler rollback` per Worker. For data, D1 Time Travel
  restores to any minute in the retention window (7 days free, 30 days paid).

### Later: `deploy-production.yml`

Same pipeline triggered from the `production` branch, with GitHub Environment
protection (manual approval) before the migration step.

## Security

The no-domain period limits which edge features are available. The plan
therefore leans on app-level controls first and turns on zone features as soon
as a domain exists.

### Edge

| Control | Without domain (`workers.dev`) | With domain (Free zone) |
|---|---|---|
| DDoS protection | Automatic | Automatic |
| TLS | Automatic HTTPS | Universal SSL, "Always Use HTTPS", HSTS |
| Cloudflare Access (Zero Trust) | Protects `workers.dev` and preview URLs | Protects `/cms` and staging hostnames |
| WAF managed rules | Not available | Free managed ruleset |
| WAF custom rules | Not available | Block bad paths, countries or user agents if needed |
| Rate limiting rules | Use the Workers rate-limiting binding instead | One free zone rule (e.g. login/checkout) plus the binding |
| Bot Fight Mode | Not available | Free |

- **Keep `dev` private with Access** until authentication exists. Login and
  checkout are not implemented yet, so a public dev URL would expose an
  unauthenticated CMS UI. The CI smoke test uses an Access *service token*.
  Cloudflare documents that the Cache API is unavailable on Workers fronted by
  Access; verify OpenNext caching still behaves on `dev`.

### Application

- **API not public:** `workers_dev: false` on `crunchicks-api`; only the web
  Worker reaches it through the service binding.
- **Rate limiting:** Workers rate-limiting binding on the API, keyed by client
  IP (`CF-Connecting-IP`), with stricter limits on future login, signup,
  coupon validation and checkout endpoints.
- **Turnstile** (free) on signup, login, password reset, coupon apply and
  checkout once those exist.
- **Security headers** are set in `frontend/next.config.ts`:
  `Content-Security-Policy` (including `frame-ancestors 'none'`),
  `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and
  `Strict-Transport-Security`. The policy does not restrict scripts yet.
  `workers.dev` addresses also send `X-Robots-Tag: noindex`, so the demo stays
  out of search engines; a real domain does not.
- **Server-side authority:** prices, totals, coupon validity and reward
  balances are computed in the API, never trusted from the browser (already a
  project rule in `AGENTS.md`).
- **Input and SQL:** Pydantic validation on every request body and query;
  parameterized SQL only (already the D1 adapter's convention).
- **CMS:** role checks in the API for every write; audit log per write
  (`docs/features/audit-log/`).
- **Payments:** use the provider's hosted or tokenized checkout so card data
  never reaches our Workers (keeps PCI scope minimal).

### Data

- D1 Time Travel for point-in-time restore.
- Weekly `wrangler d1 export` from a scheduled GitHub Action into a private R2
  bucket, for backups beyond the Time Travel window.
- Store only the personal data a feature needs. Never log tokens, passwords or
  full addresses.

### Secrets and pipeline

- Runtime secrets via `wrangler secret put` (or Secrets Store), never in
  `wrangler.jsonc` or `NEXT_PUBLIC_*` variables.
- The CI token is scoped to this account with only *Workers Scripts: Edit*,
  *D1: Edit*, *Workers KV: Edit*, *R2: Edit* and *Account Settings: Read*.
  Rotate it on team changes.
- The D1 HTTP API token (`CRUNCHICKS_D1_API_TOKEN`) is only needed for local
  scripts against remote D1. It is not used by deployed Workers.
- Dependabot alerts and version updates (free).
- Require the CI check and one review before merging into `develop` (branch
  protection or rulesets, depending on the GitHub plan for private repos).

### Monitoring and cost guardrails

- Workers Logs and Observability for errors and CPU time per request.
- Cloudflare Web Analytics (free, cookieless) for page traffic.
- Billing and usage notifications. On the free plan, exceeding a quota fails
  requests instead of charging. On the paid plan, set an alert above the
  included usage.

## Suggested platform features for this app

Free or near-free Cloudflare products that match the documented features, to
adopt only when the feature is built:

| App feature | Cloudflare product | Why |
|---|---|---|
| Menu and CMS images | R2 | Zero egress; upload pre-sized images from the CMS to avoid paid image transformations. |
| Menu and restaurant search | D1 FTS5 | Full-text search inside the existing database; no external search service. |
| Live order tracking | Durable Objects (WebSocket hibernation) | One object per order pushes status updates; start with polling if simpler. |
| Order events and notifications | Queues | Decouples order placement from email/SMS and fulfillment calls. Check plan availability. |
| Store hours, cache warm-up, cleanup | Cron Triggers | Scheduled Workers, no extra service. |
| Feature flags and site config | KV | Global reads, rare writes. |
| Bot and abuse protection on forms | Turnstile | Free, no CAPTCHA puzzles. |
| Page analytics | Web Analytics | Free, privacy-friendly. |

## Implementation phases

| # | Step | Done when |
|---|---|---|
| 1 | **Spike:** run FastAPI as a Python Worker with a D1 binding against `crunchicks-dev` | `/api/v1/restaurants` and a full menu respond; CPU time per request measured |
| 2 | Add `binding` mode to `D1Database`, Worker entry point and `wrangler.jsonc` env sections | Existing 82 tests still pass in `local` mode |
| 3 | Add OpenNext to `frontend/`, `/api/*` proxy over the service binding, `NEXT_PUBLIC_API_BASE_URL=/api` | `npm run build` + OpenNext build pass; compressed size recorded |
| 4 | `ci.yml` and `deploy-dev.yml`; GitHub Environment `dev` with secrets | Push to `develop` deploys both Workers and the smoke test passes |
| 5 | Cloudflare Access on `crunchicks-web-dev` | Only team members can open the dev URL |
| 6 | Read caching: KV menu cache, ISR tags, `Cache-Control` headers | Repeat menu loads served without D1 reads |
| 7 | Security headers, API rate-limiting binding | Headers verified; requests over the limit get `429` |
| 8 | Decide paid plan and domain based on measurements from steps 1–3 | Decision recorded here |

If step 1 fails (unsupported package, CPU or cold start too high), fall back to
Cloudflare Containers for the API and revisit this document.

## Open questions

- Which Cloudflare account and GitHub plan will host this? (Affects branch
  protection on a private repo and who owns billing.)
- Is the existing D1 database (`f1889adb-…`) the dev database or meant for
  production?
- Who should have Access to the `dev` environment (email list or domain)?
- When will a domain be purchased? Zone-level WAF, bot and rate-limit rules
  wait for it.
- Is it acceptable for the dev environment to stop serving when a free daily
  quota is hit?

## Unverified assumptions

These must be confirmed during step 1–3 and this document updated:

- All Python dependencies (`fastapi`, `pydantic-settings`, `httpx`) load in
  Python Workers. `uvicorn` is not needed there.
- OpenNext supports this app's Next.js 16.4 features, including Partial
  Prerendering and `cookies()` in `selectedRestaurant.server.ts`.
- Plan availability of the Workers rate-limiting binding and Queues on the free
  plan.
- Pricing and limits above were checked on 2026-12-14 and change over time;
  check the pricing pages before the paid-plan decision.

## References

- [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)
  and [limits](https://developers.cloudflare.com/workers/platform/limits/)
- [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)
- [Python Workers](https://developers.cloudflare.com/workers/languages/python/)
  and [querying D1 from Python Workers](https://developers.cloudflare.com/d1/examples/query-d1-from-python-workers/)
- [Python Workers cold starts](https://blog.cloudflare.com/python-workers-advancements)
- [OpenNext for Cloudflare](https://opennext.js.org/cloudflare)
- [Workers cache limitations](https://developers.cloudflare.com/workers/cache/limitations/)
