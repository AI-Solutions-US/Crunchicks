# Crunchicks Full-Stack Restaurant Platform

## Product scope

The target is a full-stack restaurant platform. Customer workflows include
restaurant discovery, a Crunchicks menu and product customization, cart and
order placement, payment, authentication, offers, rewards, and order tracking.
The `/cms` operations interface must be backed by authenticated and
authorized APIs.

## Current implementation status

The current frontend is a demo, not a production integration:

- By default (`mock` data source), the storefront, menu browsing, configured
  product customizers, offers, and restaurant selection use mock/local data.
  With `NEXT_PUBLIC_DATA_SOURCE=api`, restaurant search/selection, menus,
  product detail, and the customizer read the backend (Phase 1, demo catalog);
  see [`frontend/README.md`](./frontend/README.md) and the Phase 1 status in
  [`docs/implementation-plan.md`](./docs/implementation-plan.md).
- Delivery selection does not complete an order. The bag lives in the browser
  and follows the selected restaurant.
- With API data, customers can register, log in, edit their profile, and
  place and track pickup orders. Placing orders is switched off until payment
  exists; see
  [`docs/features/checkout/backend/orders.md`](./docs/features/checkout/backend/orders.md).
  Offers, payment, and delivery are not connected to real backend services.
  `/rewards` shows the reward list from the CMS. Customers earn points on
  completed orders and see their balance, but cannot use points yet; see [`docs/features/rewards/`](./docs/features/rewards/).
- With API data, `/cms` has staff sign-in, an order list, ordering settings
  per restaurant, admin forms to add, edit, and hide single restaurants and
  products, to change prices and availability, and to edit product options,
  to share lists of choices between products,
  to upload product and category photos or make them with AI
  ([picture maker](./docs/features/cms/backend/picture-maker.md)), rewards settings, the reward list, and points of customers, a Food Studio for ingredients and
  their photos, an editor for how a dish comes apart, and CSV import of
  restaurants, menu, and prices; see
  [`docs/features/cms/backend/`](./docs/features/cms/backend/). Its other
  sections are mock-only.
- The FastAPI backend exists with Cloudflare D1 persistence, versioned SQL
  migrations (`0001`–`0012`: catalog, staff and audit, customer accounts,
  orders, schema fixes, photos, Food Studio, recipe style, shared choices, pictures, rewards, points), and the APIs listed above. See
  [`backend/README.md`](./backend/README.md), the
  [D1 persistence README](./docs/features/foundation/backend/database/README.md),
  and the applied ER diagram in
  [`docs/architecture/database-schema-draft.md`](./docs/architecture/database-schema-draft.md).
- The backend catalog is a demo seed transcribed from client menu images; it is
  not client-approved.
- Payment, delivery, offers, and using points are not yet implemented
  in the backend.

These are current-state facts, not project exclusions. Full backend integration
for authentication, authorization, catalog and pricing, cart, order placement,
payment orchestration, rewards, tracking, and CMS is in scope. Provider choices
and business rules remain subject to the feature contracts and open decisions
in [`docs/architecture/system-integration.md`](./docs/architecture/system-integration.md).

For feature status and sequencing, see
[`docs/implementation-plan.md`](./docs/implementation-plan.md).

## Reference evidence

Chrome/Playwright research on 2026-12-10 received HTTP 403 and a Cloudflare
verification page from both Crunchicks hostnames. The Crunchicks catalog and
its item-specific options remain unknown; do not treat local fixtures or
Popeyes content as the Crunchicks product source. Popeyes observations may
inform interaction patterns only. The reported multi-store ordering flow is
not yet independently verified.

Use [`docs/reference/`](./docs/reference/) and feature research documents for
available route, component, and interaction evidence. Label findings as
observed, inferred, user-reported, or unknown; do not invent behavior to fill
evidence gaps.

## Implementation guidance

- Follow [`docs/development-workflow.md`](./docs/development-workflow.md)
  for setup, schema migrations, seeding, and remote D1 changes.
- Read root and feature-specific guidance, the system integration architecture,
  and the implementation plan before changing an integrated feature.
- Keep Next.js UI and feature services separate from FastAPI domain rules,
  authorization, persistence, and provider credentials.
- Use typed API contracts. Keep mocks explicit and separate; production API
  failures must not silently become mock success states.
- Payment collection must use an approved secure provider flow; do not handle
  raw card data in application APIs or expose provider secrets in frontend
  code.
- Coordinate API and schema changes between Frontend, Backend, and Database
  Agents. Update frontend, backend, and database documentation as applicable.
- Verify API behavior, persistence, authorization, failure states, and the
  affected browser flow before reporting integration complete.