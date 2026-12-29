# Crunchicks Restaurant Platform

Full-stack restaurant platform with a Next.js customer/storefront frontend and
a FastAPI backend. The target includes restaurant discovery, a Crunchicks menu
and item customizer, cart and order placement, payment, authentication,
rewards, order tracking, and an authorized restaurant/operations CMS.

## Current status

- The frontend runs on mock data by default. The `api` data source connects it to
  the backend and is what the Cloudflare deployment uses; see
  [`frontend/README.md`](./frontend/README.md).
- With API data these work: restaurant search, menus and the item customizer,
  customer accounts, pickup orders with tracking, and the CMS (orders,
  restaurants, products, options, prices, photos, Food Studio, CSV import,
  staff, and activity).
- Placing orders is switched off until payment exists. Payment, delivery,
  offers, using reward points, and email are not implemented.
- The menu is transcribed from client menu images. The prices that differed are
  confirmed by the owner, but the option lists are not client-approved; see
  [`backend/catalog/`](./backend/catalog/README.md).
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
