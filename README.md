# Crunchicks Restaurant Platform

Full-stack restaurant platform with a Next.js customer/storefront frontend and
a FastAPI backend. The target includes restaurant discovery, a Crunchicks menu
and item customizer, cart and order placement, payment, authentication,
rewards, order tracking, and an authorized restaurant/operations CMS.

## Current status

- The frontend runs on mock/local-state fixtures by default. An `api` data
  source mode for Phase 1 restaurant discovery and menu reads is being wired;
  see [`frontend/README.md`](./frontend/README.md) for its current state.
- The backend has the FastAPI foundation (health/readiness, error contract),
  Cloudflare D1 persistence with versioned SQL migrations, and the Phase 1
  restaurant and menu read APIs. The catalog is a demo seed transcribed from
  client menu images, not a client-approved catalog. Authentication, cart
  persistence, checkout, payment, orders, rewards, tracking, and CMS writes
  are not yet implemented.
- The configured Crunchicks site was inaccessible to the research browser.
  Until an authoritative catalog is available, local menu fixtures are not
  approved product data.
- External provider choices and several business rules are still open. See the
  system integration architecture and implementation plan before implementing
  them.

## Project layout

- `frontend/` — Next.js App Router, React, TypeScript, and Tailwind.
- `backend/` — FastAPI and Pydantic application on Cloudflare D1. See the
  [D1 persistence README](docs/features/foundation/backend/database/README.md)
  and the [database implementation plan](docs/architecture/database-implementation-plan.md).
- `docs/` — architecture, feature contracts, reference evidence, and plans.

## Start the frontend

```powershell
Set-Location frontend
npm install
npm run dev
```

Start the backend with a local D1 (SQLite) volume from `backend/` with
`docker compose up --build`. The API is available at `http://localhost:8000`;
setup, migration, seed, and test commands are documented in
[`backend/README.md`](./backend/README.md).

## Start here

- [`docs/development-workflow.md`](./docs/development-workflow.md) — setup, daily loop, migrations, seeding, and shipping to D1
- [`docs/architecture/system-integration.md`](./docs/architecture/system-integration.md)
- [`docs/implementation-plan.md`](./docs/implementation-plan.md)
- [`docs/architecture/frontend-architecture.md`](./docs/architecture/frontend-architecture.md)
- [`docs/features/`](./docs/features/)
- [`docs/reference/`](./docs/reference/)

## Branches

- `main` — initial/base branch
- `develop` — integration branch; open feature PRs against `develop`
- `production` — updated only through a PR from `develop`
