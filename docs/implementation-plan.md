# Full-Stack Implementation Plan

## Evidence basis and confidence

On 2026-12-10, Playwright CLI with Chrome again received HTTP 403 and a
Cloudflare security-verification page from both `https://crunchicks.com/` and
`https://www.crunchicks.com/`. This is an access limitation, not evidence that
the site or ordering flows do not exist. The user's Chrome session later
provided a partial view of the ordering catalog, but Playwright remains blocked.
The user identifies Crunchicks as the source for the app's sellable catalog;
treat that as a requirement, not as evidence that the browser sample is
complete or client-approved.

On the same date, `https://www.popeyes.com/` and its menu routes loaded in
Chrome. The menu categories, compact no-location product detail, and
`Start Order` route to the location selector were freshly observed. The
location search returned no nearby locations, so a selected-location full
customizer could not be rechecked. Existing Popeyes full-customizer notes and
screenshots are retained as prior-run observations and are not Crunchicks
catalog evidence. See
[`features/menu/frontend/catalog-research.md`](./features/menu/frontend/catalog-research.md).
The user-reported multi-store ordering capability remains unverified on either
current reference flow.

In a follow-up through the user's already-open Chrome window, the Crunchicks
marketing homepage loaded and its About copy described broad food types. The
Order Online link opened the DoorDash Commerce Platform page for 355 Child St,
Rochester, NY. After the user verified the page, the pickup catalog and sample
customizers loaded. The observed categories included Most Ordered, Combos,
Family Meals, Wings, Tenders, Shawarma's & Bowl, Sides Items, Desserts, Drinks,
Limited Time Offer, and Sauces. Sample customizers showed required per-product
groups, optional recommendations, and separate first/second flavor selections
for 12pc wings; the 24pc item reported four required selections, though only its
first flavor group was captured. Other checked items included a Chicken Gyro
topping/sauce group, a Chicken Over Rice modal with no visible modifiers, a
3pc Tender Combo with four required groups, and Family Meal selectors whose
sauce/side limits vary with pack size. The observed prices are location-specific
and the menu inventory is partial; exact catalog authority, current pricing,
and all item configurations still need client confirmation. Cloudflare verification
reappeared during a later product request. See
[`features/menu/frontend/catalog-research.md`](./features/menu/frontend/catalog-research.md)
for the item sample and observed options.

On 2026-12-11, the project owner provided six client menu-board images with a
broader combo, family/kids' meal, sides, beverages, desserts, smoothie,
milkshake, and sauce draft. They contain conflicting Loaded Fries combo and
Fish Sandwich-only prices and do not specify store scope or effective date.
The full transcription and non-executable seed draft are in
[`features/menu/backend/database/client-menu-evidence.md`](./features/menu/backend/database/client-menu-evidence.md).
Use these images as client-provided evidence for catalog/CMS design, but
reconcile the discrepancies and approve the release details before seeding or
publishing active prices.

### Catalog persistence implications from observed evidence

- Preserve products and product variants separately where the catalog visibly
  sells different sizes or combo forms; do not make a universal "combo" or
  "topping" schema assumption.
- Attach modifier groups to the specific product/variant. Groups can be
  required or optional, single-choice or multi-choice, and have different
  minimum/maximum selections. Observed examples include one flavor for 6pc
  wings, two separately named flavor groups for 12pc wings, four required
  selections for the 24pc item, and up-to-N sauce/side groups for family meals.
- Support repeated, quantity-sensitive slots, preselected options, option
  price adjustments, and optional recommendations/promotions. Do not infer the
  labels of the three unobserved 24pc wing groups or encode contradictory
  menu descriptions as business rules.
- Some items may expose no modifier groups in their detail modal; preserve
  that case instead of requiring every product to have toppings.
- Treat live prices/options as a Rochester-store snapshot until the client
  confirms the authoritative catalog and whether price/availability vary by
  store or fulfillment mode. The detailed, evidence-labeled sample and
  unresolved questions are in
  [`features/menu/backend/database/catalog-domain-model.md`](./features/menu/backend/database/catalog-domain-model.md).

The local frontend was checked in Playwright CLI with Chrome at `localhost:3000`.
The routes `/`, `/store-locator`, `/menu`, `/menu/section/sandwiches`,
`/menu/picker/classic-sandwich`, `/bag`, `/offers`, `/rewards`, and `/cms`
loaded. The location search for `10001` returned mock stores, and selecting a
store continued to `/menu`.

## Current implementation baseline

The backend has a FastAPI foundation on Cloudflare D1 (local SQLite mode for
development/tests, remote mode over the D1 HTTP API, and the native binding in
the deployed Worker), versioned SQL migrations, health/readiness endpoints,
the Phase 1 restaurant and menu read APIs backed by a demo seed, and the
build-order steps 1 and 2: CMS staff sign-in and CSV import (`0002`), customer
accounts (`0003`), and pickup orders (`0004`). The applied ER diagram and known
schema gaps are in
[`architecture/database-schema-draft.md`](./architecture/database-schema-draft.md). D1 replaced MongoDB on 2026-12-13; MongoDB
held no production data, so nothing was migrated (see
[`features/foundation/backend/database/README.md`](./features/foundation/backend/database/README.md)).
The frontend Phase 0 foundation includes an environment-configured typed API
adapter, an explicit mock/API data-source selector, and shared loading/error
surfaces. Phase 1 status is recorded under
[Phase 1 status](#phase-1-status-2026-12-13). The table below describes the
frontend baseline in mock mode, not the approved target scope. Authentication,
authorization, catalog/pricing, cart, order placement, payment orchestration,
rewards, tracking, and CMS integration are in scope for the full-stack
implementation.

Status labels:

- **FRONTEND ONLY — DONE:** usable demo behavior exists with mock/local state;
  no backend or production side effects are implied.
- **FRONTEND ONLY — PARTIAL:** a demo surface exists, but documented behavior
  or content is incomplete.
- **NOT IMPLEMENTED:** no working local flow exists for the described
  capability.
- **REFERENCE UNVERIFIED:** the current reference could not be inspected in
  this session; this is not a claim that the capability is absent there.

## Reference functionality and current frontend status

| Area | Functionality in scope | Reference evidence | Current app status |
|---|---|---|---|
| Storefront shell and homepage | Shared navigation/footer, mobile navigation, promotional carousel, product/story cards, privacy notice | Prior reference notes and screenshots; not rechecked against the configured URL | **FRONTEND ONLY — DONE** for the demo shell and homepage interactions. Some destinations/content and imagery remain partial. |
| Restaurant discovery | Pickup/delivery mode, location search, nearby results, selecting/changing a restaurant | Prior reference notes; locator flow documented | **FRONTEND ONLY — PARTIAL.** Search/results and selection use mock data. No real geocoder, map provider, geolocation, or restaurant inventory. |
| Menu browsing | Category landing, full menu sections, section navigation, scroll-spy and URL sync | Prior reference notes and local route verification | **FRONTEND ONLY — DONE** for local mock menu data and navigation. |
| Product details and customization | Product picker, options, quantity, validation, add-ons, add/edit bag line | Prior reference notes; local picker route verified | **FRONTEND ONLY — PARTIAL.** The demo supports configured mock products; catalog coverage, real prices, availability, and store-specific menu data are absent. |
| Offers and promo codes | Offer cards, location callback, promo-code entry/feedback | Prior reference notes; local `/offers` verified | **FRONTEND ONLY — DONE** as a mock demo. No real coupon validation or redemption. |
| Rewards | Rewards content, sign-up entry, points and reward information | Prior reference notes; local `/rewards` verified | **FRONTEND ONLY — PARTIAL.** Points/account state and rewards are simulated; no real identity, earning, or redemption. |
| Sign-up / sign-in | Account entry UI and modal interactions | Prior reference notes | **DONE** with API data for email and password, sessions, and profile. Email verification and password reset wait for a domain. |
| Bag and cart | Add/edit/remove lines, quantities, fulfillment context, order summary | Prior reference notes; local `/bag` verified | **DONE** with API data for pickup: the bag is kept in the browser and priced by the backend. |
| Ordering from multiple stores | Build an order containing items from more than one selected store | **USER-REPORTED; REFERENCE UNVERIFIED** because the configured site returned 403 | **NOT IMPLEMENTED.** The current cart cannot attribute or group items by store. |
| Checkout, payment, and order placement | Submit an order and pay | Prior reference notes document disabled payment controls / unavailable totals; no successful purchase was verified | **PARTIAL.** Pickup orders work but stay switched off until payment exists. |
| Delivery ordering | Choose delivery and complete a delivery order | Prior notes document a delivery selection surface; successful delivery checkout was not verified | **FRONTEND ONLY — PARTIAL.** A delivery mode control is present, but address validation, eligibility, fees, and order submission are not backed by services. |
| Order tracking | View status/timeline for a submitted order | No public reference flow confirmed in the current evidence | **DONE** with API data: live status page and order history. |
| Supporting customer pages | FAQs, support, company, gift cards, foundation, nutrition, and legal pages | Routes/links in prior reference notes | **FRONTEND ONLY — PARTIAL.** Route coverage exists, but some pages remain simplified or stub content. |
| Restaurant/operations CMS | Manage menu and merchandising data | Not established as a public reference feature | **PARTIAL.** Staff sign-in, `admin`/`editor` roles, a read-only product view, and CSV import of restaurants, menu, and prices work with the backend. Combinations, pricing, images, and promotions are mock views. |
| Administrative CMS | Administrative management and permissions | Not established as a public reference feature | **NOT IMPLEMENTED** as a distinct admin workflow. |
| Catering | Catering-specific ordering | Link was noted in prior reference research; excluded from current scope | **OUT OF SCOPE.** |

This table describes current frontend status, not production readiness or
project exclusions. Full-stack responsibility boundaries and provider decisions
are in [`architecture/system-integration.md`](./architecture/system-integration.md).

## Phased delivery plan

This sequence is for the full-stack target, not a list of frontend demo work
that remains. Existing mock UI may be used for demonstrations, but a phase is
complete only when its frontend and backend behavior agree on a documented
contract and the phase gate below passes. The frontend and backend agents can
work in parallel within a phase after agreeing its API contract; later phases
depend on the earlier domain boundaries.

| Phase | Feature areas | Frontend deliverables | Backend / database deliverables | Exit gate |
|---|---|---|---|---|
| **0. Local platform foundation** | FastAPI runtime, Cloudflare D1 (local SQLite mode), typed API integration, shared shell | Keep mock adapters explicitly separate from production API services; add environment-configured API access and visible loading/error states as contracts become available. Existing shell, navigation, homepage, and route demos remain usable. | Package and run the existing FastAPI app in a non-root Docker image. Add a local Compose service for the API with a persistent local D1 data volume and API health/readiness checks. Keep configuration in environment variables; run versioned migrations explicitly, not on app startup. Establish versioned API/OpenAPI, error, CORS, logging, repository-port, migration, and isolated-test conventions. | Documented local Compose startup works; `/health` and `/ready` respond correctly; backend tests pass; no secret or local `.env` is copied into the image. |
| **1. Storefront content, restaurants, and catalog** | Homepage content; restaurant discovery/store locator; pickup/delivery selection; menu browsing; product details and customization; static customer information pages | Connect homepage, restaurant search/selection, menu sections, product configuration, and availability/price states to typed services. Preserve responsive shell, route behavior, and original/licensed-safe assets. Keep static company, story, FAQ, and legal content frontend-owned when approved; do not imply delivery is orderable merely because a mode selector exists. | Contract restaurant and catalog reads, published releases, product variants/modifier validation, store-specific availability/prices where confirmed, and published homepage content. Add only schema/index changes justified by contracts and catalog evidence. | Client-approved Crunchicks catalog and location rules are loaded through APIs; menu and configuration data are authoritative; location/catalog failure states are tested. |
| **2. Identity and account foundation** | Sign-up/sign-in, session lifecycle, account/profile, guest identity, authorization foundation | Replace simulated account/localStorage state with the approved backend session flow; show signed-in, signed-out, verification, recovery, and failure states only as defined by the contract. | Approve identity provider and account policy; implement registration/sign-in, verification/recovery, backend-managed sessions, ownership checks, and permission dependencies. Keep tokens out of localStorage and logs. | Session lifecycle, ownership, authorization failures, and account persistence pass API and browser tests. |
| **3. CMS, audit, offers, and rewards** | Authenticated operations CMS; catalog/offer management and publishing; audit log; offer cards/promo codes; rewards/points | Connect CMS reads/writes and publishing feedback; connect public offers, promo validation, rewards summary/history, and eligibility results. Replace the simulated points and offer-code outcomes. | Define CMS roles/scopes and publishing workflow; implement authorized writes, validation, audit events, offer eligibility/redemption, and rewards ledger/balance operations. Coordinate atomicity/idempotency with cart and orders. | Unauthorized CMS access is rejected server-side; audited writes, offer outcomes, and rewards rules are covered by isolated persistence and API tests. |
| **4. Persistent cart, quote, and fulfillment selection** | Bag/cart; item add/edit/remove/quantity; pickup/delivery context; restaurant attribution; checkout preview | Connect bag/cart views and product customizer add/edit to the persisted cart and server quote. Display backend validation, availability, totals, and service errors without mock-success fallback. | Define guest/account cart identity, line snapshots, persistence/expiry, quote contract, authoritative pricing/taxes/fees/discounts, and fulfillment eligibility. Resolve whether multiple restaurants may be in one cart before choosing grouping and checkout behavior. | Cart state survives reload and is scoped to its owner/context; server recalculates configuration and totals; invalid/stale lines and quote failures are handled. |
| **5. Orders, payment, and tracking** | Checkout/order placement; payment; order history/status; customer tracking; fulfillment integration | Implement checkout confirmation, secure provider handoff, order confirmation/history, and live status/error states. Replace the mock order timeline only when a real order/status contract is ready. | Approve payment and fulfillment providers, state machines, cancellation/refund, fees/taxes, and webhook rules. Implement idempotent order creation, provider-hosted/tokenized payment handoff, verified callbacks, reconciliation, authorized tracking, and status history. Never accept raw card data or trust browser redirects as payment confirmation. | Sandbox checkout is idempotent; webhook verification/replay handling and ownership checks pass; tracking reflects persisted order events; tests trigger no live external side effects. |
| **6. Remaining customer and operational capabilities** | Support workflows; dynamic nutrition/gift-card data; recommendations; remaining reference-parity work | Complete documented supporting routes and accessible/responsive interaction gaps. Keep static content local only when it is approved and not operationally managed. Add personalized recommendations only if product requirements approve personalization. | Define contracts before adding dynamic support, gift-card, nutrition, recommendation, or notification integrations. Add authorization, privacy, retention, and audit requirements where applicable. | Each dynamic capability has an approved owner/provider and a tested contract; no placeholder is represented as a successful production action. |
| **7. Release readiness** | Cross-platform quality, operations, security, recovery, deployment | Verify full customer and CMS journeys on desktop/mobile, API loading/error states, and accessibility; confirm production API origins and environment configuration. | Verify API/database/repository/end-to-end suites, indexes and migrations, authorization, observability, secret handling, backup/restore, recovery, and deployment topology. | Project owner approves unresolved provider/business rules; production-like release checks pass with sandbox/test services and documented operational ownership. |

### Build order from 2026-12-15

Project owner decisions: Workers Paid plan ($5/month), Stripe for payment,
email and password for customers, pickup plus a courier service, and guests may
order. Each step is one pull request into `develop`.

| Step | Scope | Needs from the owner |
|---|---|---|
| 1. Customer accounts | Register, log in, profile | Done |
| 2. Bag and pickup orders | Server-side prices and totals, guest and account orders, order history and tracking, staff order list with status changes | Done; enter each restaurant's sales tax, hours, and preparation time in the CMS |
| 3. Payment | Stripe hosted checkout, verified webhooks, refunds from the CMS | Stripe account and test keys |
| 4. Courier delivery | Delivery address, quote, dispatch, courier status | Choice of service (for example DoorDash Drive or Uber Direct), its business account, and who pays the fee |
| 5. Offers | Offers and promo codes, managed in the CMS, applied by the server | Which discounts exist and whether they combine |
| 6. Rewards | Points ledger, earning on completed orders, redemption | Earning rate (the site currently says 10 points per $1) and reward list |
| 7. CMS single items | Add, edit, and hide single restaurants and products one at a time, and change prices and availability per restaurant, from forms in the CMS. CSV import stays for bulk changes. | Done (admin only; editor rules not designed yet). See [`features/cms/backend/catalog-editing.md`](./features/cms/backend/catalog-editing.md). |
| 7b. CMS product options | Add, edit, and remove a product's option groups (for example spice level or sauce choice) and their choices from the product's page in the CMS: the group title, how many choices are allowed, which variants it applies to, each choice's extra price, and preselected choices. Same rules as step 7: admins only, live at once, audited, stale saves rejected. No schema change. CSV import stays for bulk changes. Done (2026-12-20). See [`features/cms/backend/catalog-editing.md`](./features/cms/backend/catalog-editing.md#product-options) and the plan in [`features/cms/backend/product-options-plan.md`](./features/cms/backend/product-options-plan.md). | Still needed from the owner: the real Crunchicks option lists per product (spice levels, sauces, add-ons, and their prices). The demo menu has few options, and the live site could not be researched. Research and client questions: [`crunchicks-options-research.md`](./features/menu/backend/database/crunchicks-options-research.md). |
| 8. CMS images | Upload product and offer images to Cloudflare R2 | Image rights |
| 8b. Pictures and exploded view | Photo while adding a product, option pictures from the Food Studio, and an editor for how a dish comes apart | Done, with pictures from staff or [made with AI](./features/cms/backend/picture-maker.md). A trial with the real AI service follows after the deploy. See [`features/cms/pictures-and-exploded-view-plan.md`](./features/cms/pictures-and-exploded-view-plan.md). |
| 9. Email and two-factor sign-in | Verification, password reset, receipts, 2FA for staff | A domain and an email provider |

Online ordering stays switched off for customers until step 3, so nobody can
place an order that is never paid for.

### Phase dependencies and decisions

- Phase 0 is complete on the FastAPI/D1 foundation. Compose and local D1 mode
  are a development environment, not a decision about production hosting or
  how the production API reaches D1. Backend Phase 0 conventions and local Compose
  verification are recorded in
  [`features/foundation/backend/README.md`](./features/foundation/backend/README.md).
  Frontend Phase 0 environment configuration, the shared API adapter/error
  contract, the explicit mock/API data-source selector, and loading/error
  surfaces are recorded in
  [`features/foundation/frontend/README.md`](./features/foundation/frontend/README.md).
  Wiring feature services to approved contracts remains Phase 1 work.
- Phase 1's production exit gate depends on an authoritative Crunchicks
  catalog and approved location, pricing, and fulfillment sources. For
  functional development the project owner accepted (2026-12-13) the demo seed
  transcribed from client menu images in place of client-approved data.
  Existing fixtures and Popeyes observations are not production catalog
  content.
- Phase 2's identity provider, verification/recovery behavior, and session
  topology must be approved before real authentication is implemented.
- Phase 3 depends on approved CMS roles, offer eligibility, rewards accounting,
  and audit retention/atomicity rules.
- Phase 4 must not assume multi-store carts, delivery eligibility, tax, or fee
  policy; resolve them before persistence and quote contracts are finalized.
- Phase 5 requires approved payment and fulfillment providers. Use sandbox or
  mocks in local development and tests; never enable live side effects by
  default.
- Phase 6 is partly independent and may proceed earlier for approved static
  pages. Provider-backed or personalized capabilities remain gated by their
  contracts.

Feature contracts belong in `docs/features/<feature-name>/backend/`; schema
and migration decisions belong in each feature's `backend/database/`. Keep
frontend behavior and API/domain documentation synchronized as each phase is
implemented. Shared boundaries are in
[`architecture/system-integration.md`](./architecture/system-integration.md)
and persistence guidance is in
[`architecture/database-implementation-plan.md`](./architecture/database-implementation-plan.md).

## Phase 1 status (2026-12-13)

Phase 1 is **functionally complete on demo data**. The production exit gate
("client-approved catalog and location rules") is not met and is waived for
functional testing by the project owner. It must be satisfied before release.

| Exit-gate item | Status |
|---|---|
| Catalog and location rules loaded through APIs | **Done with demo data.** D1 holds 3 demo stores and the published `phase1-demo-v1` release (9 categories, 40 products, 225 store prices), seeded from the client menu-image transcription. Not client-approved. |
| Menu and configuration data are authoritative | **Done.** In `NEXT_PUBLIC_DATA_SOURCE=api` mode, restaurant search/selection, menu sections, product detail, and the customizer read the backend; prices and option adjustments come from the API. `POST .../configuration-check` validates a configuration server-side (structural, no pricing). |
| Location/catalog failure states tested | **Done.** Backend tests cover unknown restaurant/product (`404`), unpublished or missing catalog (empty menu), malformed input (`422`), and database unavailable (`503`). The frontend shows choose-a-restaurant, no-menu, unavailable-product, item-not-found, and error-boundary states, with no mock fallback in API mode. |

Implemented:

- Backend: D1 persistence (local/remote), migration `0001_phase1_catalog`, the
  idempotent demo seed, and the restaurant, menu, product, and
  configuration-check endpoints. See
  [`features/foundation/backend/database/README.md`](./features/foundation/backend/database/README.md),
  [`features/restaurants/backend/README.md`](./features/restaurants/backend/README.md),
  and [`features/menu/backend/README.md`](./features/menu/backend/README.md).
- Frontend: API-mode services and mappers, store context through the
  `crunchicks_restaurant_id` cookie, and restaurant text search (no geocoder).
  See [`features/restaurants/frontend/README.md`](./features/restaurants/frontend/README.md),
  [`features/store-locator/frontend/README.md`](./features/store-locator/frontend/README.md),
  and [`features/menu/frontend/README.md`](./features/menu/frontend/README.md).
- Verified: backend pytest suite; wrangler local D1 migration and seed;
  Docker image; frontend `tsc`, lint, and mock/API builds; and a Playwright
  run of locator → menu → customizer → bag against the seeded backend.

Open before the production gate (owner/client decisions, not code gaps):

- Client approval of the catalog, prices, store list, addresses, and hours.
  The draft's known conflicts remain (for example Loaded Fries Combo `$16.89`
  vs `$10.89`; the seed uses the designed-board `$10.89`, so Combo and
  Loaded Fries Only currently cost the same).
- Missing product configuration evidence: most products have no modifier
  groups (for example "choice of dipping sauce" on tenders is not modeled).
- Homepage published content has no backend contract. In API mode the
  homepage shows static, price-free content (CMS/content decision, Phase 3).
- Geocoding/map provider and store-specific prices/availability are undecided.
  The API reaches D1 as a Cloudflare Python Worker through a native binding.
- Remote D1 is migrated, and seeded when empty, by the Cloudflare deploy
  (`scripts/deploy-cloudflare.sh`).

## Next planning work

1. Project owner confirms the open decisions listed below and supplies the
   authoritative Crunchicks menu source; the browser observations are partial
   and should be reconciled against that source.
2. Backend and Frontend Agents agree on Phase 1 restaurant/catalog contracts
   and divide implementation into API/persistence and client-consumption tasks.
   Use the Database Agent for schema/index changes and conformance requirements.
3. Implement feature slices end-to-end in dependency order, with contract and
   API/database tests before connecting production UI. Keep mocks explicitly
   selected for demo/test use.
4. Continue approved static customer-page and visual-parity work from
   [`reference/inconsistencies.md`](./reference/inconsistencies.md) alongside
   integration, keeping reference observations distinct from business rules.

## Shared components

- Header and mobile bottom navigation
- Footer
- Location selector/modal
- Carousel
- Promotional card
- Product card
- Menu category card
- Menu section navigator (desktop sidebar / mobile tabs)
- Product detail modal
- Offer card
- Cookie/privacy dialog
- Bag indicator and bag summary

## Cross-cutting integration dependencies

1. Agree and document request/response, validation, authorization, error, and
   persistence guarantees before integrating each feature.
2. Keep provider clients, credentials, authoritative pricing, and privileged
   decisions in the backend; keep UI state and accessible presentation in the
   frontend.
3. Update the frontend and backend feature documents together; add database
   design/migration notes when persisted data changes.
4. Verify success and failure states, authorization, persistence, mobile
   behavior, and external-provider isolation at each phase gate.

## Out of scope

- Catering routes and pages
- Provider selection or production credentials before project-owner approval
- Unverified multi-store cart behavior until the business rule is confirmed
- Production deployment details until hosting and operations are selected

## Missing information

- Exact brand hex values
- Tablet/intermediate breakpoints
- Address search results in this environment
- Authoritative and complete Crunchicks catalog, current prices, nutrition,
  availability, and item-specific customization fields; the browser provides
  a partial, store-scoped sample and client-provided menu images are a
  conflicting, unversioned draft
- Authentication provider, session topology, account verification/recovery,
  and CMS roles/permissions
- Payment provider, supported methods, refunds, webhook lifecycle, tax/fee
  policy, and checkout state transitions
- Geocoding, restaurant inventory, delivery eligibility, and fulfillment
  providers
- Whether a cart can contain items from multiple restaurants
- Cart persistence, order lifecycle, rewards earning/redemption, and tracking
  source contracts
- Hosting topology, API origins, deployment environments, monitoring, and
  production support ownership
- Authenticated loyalty state after login was verified as `0 Points`;
  redemption and order-dependent behavior require an approved business rule

