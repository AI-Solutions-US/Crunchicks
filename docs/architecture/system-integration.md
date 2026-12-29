# Full-Stack System Integration

## Status

This is the target architecture. Restaurants, menus, customer accounts, pickup
orders, tracking, and the CMS follow it today when the frontend uses API data;
payment, delivery, offers, and using reward points are not built. The frontend still runs on
mock data by default. Cloudflare D1 is the approved
database provider; see the
[D1 persistence README](../features/foundation/backend/database/README.md).
The decisions below
establish boundaries; they do not select external providers or invent
restaurant, pricing, rewards, or CMS business rules.

## Responsibilities

```text
Browser
  └── Next.js frontend
        └── typed feature services / API adapter
              └── FastAPI /api/v1
                    ├── feature services and domain validation
                    ├── feature-owned repository ports
                    ├── Cloudflare D1 adapter (local SQLite / HTTP API / Worker binding)
                    └── external-service adapters (identity, payment, maps,
                        messaging, fulfillment; provider choices TBD)
```

### Frontend

- Own presentation, route composition, user interaction state, and
  accessibility.
- Call backend operations through feature service modules and a shared typed
  API adapter. Presenters and UI components must not construct endpoint
  requests directly.
- Use server-side data reads where the Next.js route architecture benefits
  from them; use small client boundaries for interactive flows.
- Never decide authorization, final availability, authoritative price/tax,
  order acceptance, rewards eligibility, or payment status.
- Show loading, empty, validation, authorization, conflict, and service-error
  states from actual backend responses. Do not silently substitute mock
  success responses when an API fails.
- Keep any mock implementation explicitly selected for tests/demo use and
  separate from production API services.

### Backend

- Own API validation, authorization, business rules, final pricing and
  availability checks, persistence, transaction boundaries, and external
  service calls.
- Use FastAPI and Pydantic v2. Cloudflare D1 is the provider; keep persistence
  behind feature-owned repository ports and evaluate documented access patterns
  and consistency requirements before adding another provider.
- Follow the repository-port and provider implementation plan in
  [`database-implementation-plan.md`](./database-implementation-plan.md).
- Keep provider-specific clients behind backend adapters. Do not put provider
  credentials in frontend configuration or return secrets to the frontend.
- Generate and publish OpenAPI from the backend. The backend OpenAPI contract
  is the canonical API description; select and document the TypeScript client
  generation/validation workflow during bootstrap.

## API conventions

- New application endpoints use `/api/v1/`; do not rename a future established
  contract without a migration plan.
- Use resource-oriented operations and explicit Pydantic request/response
  models. Document required fields, validation, authorization, status codes,
  and error behavior in feature backend docs.
- Use one shared error representation for validation, missing resources,
  forbidden operations, conflicts, and provider failures. Do not expose
  stack traces or provider secrets. The bootstrap error envelope and codes are
  recorded in
  [`features/foundation/backend/README.md`](../features/foundation/backend/README.md).
- Include a request/correlation identifier in logs and error reporting without
  logging credentials, payment data, or sensitive personal data. The bootstrap
  contract propagates or generates `X-Request-ID` and returns it in error
  bodies.
- Represent money with an exact decimal-safe API/database contract and an
  explicit currency. The exact JSON representation must be fixed in the first
  pricing API contract; do not use binary floating-point arithmetic for
  authoritative totals.
- Paginate potentially unbounded lists and use deterministic ordering.
- Keep public API base URLs configurable by environment. Browser-visible
  environment variables may contain public origins only.

## Authentication and authorization

- Real sign-up, sign-in, session lifecycle, and authorization are in scope.
- The backend is authoritative for user identity, session validity, ownership,
  and permissions. Never trust a client-provided role or user ID as proof of
  access.
- Prefer a backend-managed secure session using `HttpOnly`, `Secure`, and
  appropriate `SameSite` cookies. Final cookie/session topology is a bootstrap
  decision; if cross-origin cookies are used, define explicit CORS and CSRF
  protections.
- Do not place session tokens or credentials in localStorage. Do not log them.
- CMS routes and API operations require backend-enforced roles/permissions;
  hiding a UI control is not authorization.
- Customers and CMS staff have separate backend-managed accounts; see
  [customer accounts](../features/login-signup/backend/accounts.md) and
  [staff sign-in](../features/cms/backend/authentication.md). Account recovery
  and verification are unresolved, and the CMS roles need owner confirmation.

## Orders and payments

- Order placement and payment orchestration are in scope. The backend must
  revalidate the cart, catalog availability, store, pricing, fees, taxes,
  discounts, and fulfillment constraints at submission time.
- Do not trust browser-submitted totals or treat a successful UI transition as
  an accepted order.
- Use a documented idempotency strategy for order/payment creation and
  duplicate submissions. Payment confirmation must come from a verified
  provider result/webhook, not a browser redirect alone.
- The browser must not send raw card data to the application API. Use the
  selected payment provider's approved hosted/tokenized collection flow; the
  backend creates and confirms provider payment sessions/intents.
- Stripe's hosted checkout is the provider. Supported payment methods, refund/void
  behavior, webhook verification, fees, and the exact payment lifecycle remain TBD.
  Sales tax is one rate per restaurant.
- Do not trigger production charges, orders, messages, or fulfillment from
  local development or tests. Use provider sandboxes and isolated test
  credentials.

## Feature ownership map

| Domain | Backend owns | Frontend consumes |
|---|---|---|
| Restaurants | Search/nearby results, store details, fulfillment eligibility, hours/availability source | Search results, selected store, pickup/delivery eligibility |
| Menu and customization | Published catalog, variants, modifier rules, store-specific availability/prices | Categories, products, configurable groups, server-resolved price/availability |
| Homepage content | Published campaigns and merchandising references, active schedules | Promotional content, featured product/offer cards |
| Cart/bag | Persisted cart, line validation, modifier validation, authoritative quote/totals | Cart view, quantities, configuration summary, quote/error states |
| Offers and rewards | Coupon validation/redemption, account points/ledger, eligibility rules | Offer data, validation outcomes, points/reward display |
| Identity | Registration/login, session, user profile, permissions | Sign-in state and authorized UI, without local authority |
| Checkout/orders/payments | Order validation/creation, payment lifecycle, provider events, status | Checkout confirmation, payment state, order reference |
| Tracking | Authorized order status/events and fulfillment integration | Timeline and current status |
| CMS | Role-protected management of catalog and supported content, validation, persistence, publishing, audit | Management forms/tables and action feedback |

These are responsibility boundaries, not fully specified business contracts.
Feature-specific inputs, outputs, validation, and status transitions belong in
the corresponding `docs/features/<feature-name>/backend/` documents.

## Local development and deployment

- Use separate frontend/backend environment configuration. Commit only
  placeholder `.env.example` files; never commit live credentials.
- The frontend reads public API configuration from
  `NEXT_PUBLIC_API_BASE_URL` and an explicit `NEXT_PUBLIC_DATA_SOURCE` selector
  (`mock` by default). The shared adapter defaults to
  `credentials: "same-origin"`.
- Document verified startup, migrations, seeds, tests, and service URLs in
  `frontend/README.md` and `backend/README.md`.
- Traffic is same-origin: the frontend proxies `/api/v1/*` to the API, locally and
  on Cloudflare. Configure explicit trusted CORS origins only when needed;
  do not use wildcard origins with credentials.
- Keep production, staging, provider sandbox, and local configurations
  separate. Disable real provider side effects outside explicitly authorized
  production workflows.
- Use isolated databases and provider mocks/sandboxes for tests. Never run
  destructive migrations or live checkout tests against production.

## Integration verification

Every integrated feature should verify:

1. The frontend and backend agree on the documented request/response types.
2. Success, validation, empty, unauthorized/forbidden, conflict, and
   dependency-failure states are handled.
3. Authorization is enforced by the API, not only the UI.
4. Persisted state survives reloads and can be retrieved through the API.
5. Pricing and state transitions are calculated/validated by the backend.
6. External provider calls are mocked or sandboxed in tests.
7. An end-to-end test covers the user flow without real provider side effects.

## Decisions still required

- D1 backup/restore and operational ownership; see the
  [database implementation plan](./database-implementation-plan.md).
- Client approval of the menu's option lists; see
  [`backend/catalog/`](../../backend/catalog/README.md#assumptions). The live
  reference was blocked by Cloudflare; see
  [`../features/menu/frontend/catalog-research.md`](../features/menu/frontend/catalog-research.md).
- Email verification and recovery policy, once a domain exists. Customers sign in
  with email and password (decided 2026-12-15).
- Payment methods, refunds, and webhook lifecycle. Stripe with its hosted
  checkout is the provider (decided 2026-12-15).
- Which courier service delivers (pickup plus courier delivery is decided),
  geocoding/maps, delivery eligibility, and fees.
- Whether carts can contain items from multiple restaurants. This was
  user-reported but not verified on the reference.
- Rewards earning/redemption rules and account history.
- What the CMS `editor` role may do, whether an approval workflow is needed, and
  audit retention.
- Domain name and production operations. Hosting is Cloudflare Workers; see
  [Deploying to Cloudflare](../../frontend/README.md#deploying-to-cloudflare) and
  the [deployment plan](./cloudflare-deployment-plan.md).

Agents must resolve these decisions with the project owner or authoritative
business documentation; do not infer them from the Popeyes reference.
