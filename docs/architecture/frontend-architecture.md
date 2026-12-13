# Frontend Architecture

## 1. Assessment

The frontend is a fresh Next.js 16 App Router project located in `frontend/`.

### Current configuration

- Next.js: 16.4.6
- React: 19.3.0
- React DOM: 19.3.0
- TypeScript: strict mode
- Tailwind CSS: 4.3.3
- ESLint: 9 with Next.js configuration
- App Router: `frontend/app`
- Package alias: `@/*` maps to `frontend/*`
- Available scripts: `dev`, `build`, `start`, and `lint`

The frontend already contains implemented storefront, menu, cart, CMS, and
supporting-page routes with feature-level components, hooks, and mock services.
The backend foundation uses Cloudflare D1 with versioned SQL migrations, and
the Phase 1 restaurant and menu read APIs exist; other feature APIs and
repositories are not yet implemented. Preserve the existing
App Router location and feature organization while replacing production mock
reads/writes with the typed API services described in
[`system-integration.md`](./system-integration.md). Do not introduce a state
library or component framework without a demonstrated need.

## 2. Route Structure

Use the existing `frontend/app` directory rather than relocating the application or introducing a second routing system.

```text
frontend/app/
â”œâ”€â”€ layout.tsx
â”œâ”€â”€ page.tsx
â”œâ”€â”€ menu/
â”‚   â”œâ”€â”€ page.tsx
â”‚   â”œâ”€â”€ section/[sectionId]/page.tsx
â”‚   â”œâ”€â”€ picker/[productId]/page.tsx
â”‚   â””â”€â”€ bundle/[bundleId]/page.tsx
â”œâ”€â”€ store-locator/
â”‚   â””â”€â”€ page.tsx
â”œâ”€â”€ offers/
â”‚   â”œâ”€â”€ page.tsx
â”‚   â”œâ”€â”€ apply/page.tsx
â”‚   â””â”€â”€ [offerId]/page.tsx
â”œâ”€â”€ rewards/
â”‚   â””â”€â”€ page.tsx
â”œâ”€â”€ signup/
â”‚   â””â”€â”€ page.tsx
â”œâ”€â”€ cart/
â”‚   â””â”€â”€ page.tsx
â”œâ”€â”€ orders/
â”‚   â””â”€â”€ [orderId]/page.tsx
â”œâ”€â”€ support/
â”‚   â””â”€â”€ page.tsx
â””â”€â”€ cms/
    â”œâ”€â”€ layout.tsx
    â”œâ”€â”€ page.tsx
    â”œâ”€â”€ products/
    â”œâ”€â”€ combinations/
    â”œâ”€â”€ pricing/
    â”œâ”€â”€ images/
    â””â”€â”€ promotions/
```

Route groups may be added later if storefront, customer, restaurant-CMS, or admin-CMS layouts become necessary. Catering routes are outside the current scope. CMS routes are frontend in-scope only for CMS interfaces; authentication, authorization, persistence, publishing, and media storage remain backend responsibilities.

Supporting legal and company pages can use explicit routes when implemented. They should remain lightweight compositions of shared page components rather than independent application shells.

## 3. Shared Layout

The root layout should provide:

- Global metadata
- HTML and body defaults
- Shared design tokens and base styles
- Storefront header and footer

The storefront shell should remain a shared layout, while route pages compose feature containers. Do not add a provider for application state unless cross-feature state becomes necessary.

## 4. Source Organization

Add domain code under `frontend/src/` so the existing route convention stays separate from reusable and feature code.

```text
frontend/src/
â”œâ”€â”€ components/
â”‚   â”œâ”€â”€ ui/
â”‚   â””â”€â”€ shared/
â”œâ”€â”€ features/
â”‚   â”œâ”€â”€ home/
â”‚   â”œâ”€â”€ restaurants/
â”‚   â”œâ”€â”€ menu/
â”‚   â”œâ”€â”€ offers/
â”‚   â”œâ”€â”€ rewards/
â”‚   â”œâ”€â”€ cart/
â”‚   â”œâ”€â”€ checkout/
â”‚   â”œâ”€â”€ tracking/
â”‚   â”œâ”€â”€ recommendations/
â”‚   â””â”€â”€ cms/
â”œâ”€â”€ hooks/
â”œâ”€â”€ lib/
â”œâ”€â”€ services/
â”œâ”€â”€ types/
â””â”€â”€ data/
```

Create only directories that contain implementation. Do not create placeholder files.

### UI components

Generic UI components belong in `src/components/ui/`:

- Button
- Input
- Card
- Badge
- Dialog
- Tabs
- Form controls

Keep these components prop-driven and framework-independent where practical.

### Shared components

Store application-level reusable components in `src/components/shared/`:

- Header
- Mobile navigation
- Footer
- Location prompt
- Page container
- Empty state

### Feature components

Feature-specific cards, summaries, and sections belong in `src/features/<feature>/components/`.

## 5. Feature Boundaries

## 5.1 Expanded Project Scope

The reconstruction scope includes the following product modules:

1. Home page and theme design
2. Product category module
3. Item details and pricing
4. Order module for combinations and bundles of items
5. Order placement
6. Payment module
7. Delivery tracking
8. Rewards
9. CMS system
10. Deployment and testing
11. Recommendation module

The following remain the project-owner/backend or operations responsibilities:

1. Product description data preparation
2. Product image data preparation
3. Product combinations based on supplied business rules
4. Data insertion and management through the CMS
5. Production monitoring
6. Deployment server and infrastructure cost

The frontend is one part of the full-stack target. It consumes typed FastAPI
contracts and owns UI state; the backend owns authorization, domain rules,
final pricing, persistence, payment orchestration, and external-provider
calls. Shared boundaries and open provider decisions are documented in
[`system-integration.md`](./system-integration.md).

### Payment boundary

The frontend implementation should include:

- Payment method selection UI
- Order summary and confirmation states
- Loading, success, failure, and retry UI
- Typed payment and checkout service contracts
- Provider sandbox/test responses for verification

The frontend must not collect or transmit raw card data or make the final
payment decision. The backend creates/verifies the provider payment session;
the browser uses only the approved secure provider-hosted/tokenized flow.
Provider and payment lifecycle choices must be recorded before implementation.

### CMS boundary

The CMS system is in scope at the product and operations level, but the
frontend architecture must separate:

- **Public storefront components:** consume published menu, promotion,
  restaurant, and tracking data.
- **CMS interfaces:** manage products, combinations, images, pricing,
  availability, promotions, and locations.
- **CMS backend responsibilities:** authentication, authorization, validation,
  persistence, media storage, publishing, audit history, and monitoring.

CMS pages call authorized backend APIs. CMS write operations, role checks,
publishing, and audit behavior are backend responsibilities; client-side
visibility checks are not authorization.

### Home

Responsibilities:

- Promotional carousel
- Pickup/delivery entry points
- Crowd-favorite products
- Promotional cards
- Privacy dialog presentation

Interactive carousel and dialog behavior may use a small client boundary.

### Restaurants

Responsibilities:

- Store-locator UI
- Pickup/delivery mode
- Address/search input
- Near-me action
- Restaurant results from the location/restaurant API
- Selected-location state

Use a feature hook for search and selection state. Geocoding and location
provider integrations remain backend/provider decisions; request device
geolocation only under the documented privacy and permission behavior.

### Menu

Responsibilities:

- Menu category listing
- Single-page section navigation with scroll-spy and `?sectionId` sync
- Grouped menu sections rendered from one route
- Product cards
- Route-backed product modal (with standalone fallback) and bundle views
- Location availability messaging

The landing page and section pages load through typed menu services backed by
the API. Product customization controls should be isolated in client
components. The section navigator, scroll-spy, and modal shell are client
components; see
[`../features/menu/frontend/section-browsing.md`](../features/menu/frontend/section-browsing.md) and
[`../features/menu/frontend/product-modal.md`](../features/menu/frontend/product-modal.md).

### Offers

Responsibilities:

- Offer cards
- Promo-code entry
- Location-dependent availability
- Store-locator callback parameters

Coupon validation/redemption and loyalty operations use backend contracts.
The frontend renders server-calculated eligibility and outcomes; it does not
grant discounts or points locally.

### Rewards

Responsibilities:

- Rewards promotional content
- Reward tiers
- FAQ tabs
- Account state presentation
- Sign-in and account-state UI backed by the identity/session API

Use the backend-owned session and permissions. Do not treat local component
state or a client-provided role as authentication.

### Cart

Responsibilities:

- Bag items
- Fulfillment mode
- Quantity controls
- Totals
- Checkout summary

Use feature services and a custom hook to access persisted cart state, with
local UI state for transient edits. Keep the backend authoritative for cart
contents, pricing, totals, and order eligibility.

### Supporting pages

Implement lightweight customer pages only after core storefront features. This includes FAQ, support, company, gift cards, foundation, nutrition, and legal information.

## 6. Container-Presenter Pattern

Apply the pattern only when it gives meaningful separation.

### Server-side containers

Route containers may be thin async Server Components that call typed mock services and pass data to presenters.

Example:

```text
MenuRouteContainer
  â”œâ”€â”€ menuService.getCategory(...)
  â””â”€â”€ MenuSectionPresenter
```

### Client containers

Use client containers for stateful interactions such as:

- Carousel
- Location selection
- Product customization
- Cart quantities
- Promo-code entry
- Auth-modal presentation

### Presenter rules

Presenters should receive explicit typed props and callbacks. They should not fetch services or coordinate feature-level application state.

## 7. Custom Hooks

Create hooks only for meaningful stateful responsibilities:

- `useCarousel`
- `useLocationSelection`
- `useMenuFilters`
- `useProductCustomization`
- `useOffers`
- `useCart`
- `useSignupModal`

Avoid hooks for ordinary derived values or one-line calculations.

## 8. API Services and Mock Data

Use typed feature services as the frontend data boundary. Production services
call the shared API adapter; mock implementations remain explicit and are used
only by tests or selected demo fixtures. For example:

```text
src/features/menu/
â”œâ”€â”€ data/mockMenu.ts
â”œâ”€â”€ services/menuService.ts
â”œâ”€â”€ types/menu.types.ts
â”œâ”€â”€ hooks/useMenuFilters.ts
â”œâ”€â”€ containers/MenuContainer.tsx
â”œâ”€â”€ presenters/MenuPresenter.tsx
â””â”€â”€ index.ts
```

Service contracts should map API responses into feature-domain types:

- `getMenuCategories()`
- `getMenuSection(sectionId)`
- `getMenuProduct(productId)`
- `getOffers()`
- `getRestaurants(query)`
- `getCart()`

Mock operations must be described as mock behavior in code and documentation.
Never silently fall back to mock success data when a production API call fails.
Do not duplicate backend business rules in frontend services.

### Implemented Phase 0 foundation

- [`frontend/src/lib/config/environment.ts`](../../frontend/src/lib/config/environment.ts)
  reads `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_DATA_SOURCE` (`mock` by
  default). `NEXT_PUBLIC_*` values are build-time inlined; a relative API base
  is supported only in the browser.
- [`frontend/src/lib/api/client.ts`](../../frontend/src/lib/api/client.ts) is the
  shared typed request adapter. It handles URL/query composition, JSON
  request/response bodies, timeouts, abort signals, `no-store` defaults, and
  the backend error envelope.
- [`frontend/src/lib/api/errors.ts`](../../frontend/src/lib/api/errors.ts)
  defines `ApiError` with `code`, `status`, `requestId`, and `details`, and
  maps non-envelope responses to stable codes.
- [`frontend/src/lib/api/dataSource.ts`](../../frontend/src/lib/api/dataSource.ts)
  provides `mockService(operation, loader)`. Feature services call it so mock
  fixtures are returned only while `NEXT_PUBLIC_DATA_SOURCE=mock`; API mode
  fails explicitly with `DataSourceNotConfiguredError` until a contract and
  adapter exist.
- [`frontend/src/components/ui/LoadingState.tsx`](../../frontend/src/components/ui/LoadingState.tsx)
  and
  [`frontend/src/components/ui/ErrorState.tsx`](../../frontend/src/components/ui/ErrorState.tsx)
  provide shared accessible loading/error presentation. `app/loading.tsx` and
  `app/error.tsx` apply them at the route level.

Feature service modules remain the only data boundary; presenters and UI
components do not import fixtures or call `fetch` directly.

## 9. Design Tokens

Replace the create-next-app defaults only when implementing the visual foundation.

Add Tailwind theme values for:

- Brand orange
- Brand cream/light surface
- Primary dark text
- Secondary text
- Border colors
- Success/error states

Exact brand hex values remain unresolved until measured from the reference. No placeholder values should be presented as verified brand colors.

Typography should use a local or licensed replacement for `Chicken Sans` if project assets do not provide permission to reuse the brand font. Until then, use the existing Geist fallback or an equivalent system font and record that as a limitation.

The Tailwind breakpoint set should be retained initially. Exact custom reference breakpoints should not be invented.

## 10. Server and Client Boundaries

Server Components are the default:

- Route pages
- Layout composition
- Route-level API reads where appropriate
- Static promotional content
- Page metadata

Client Components should be limited to:

- Carousel controls
- Dialog and modal state
- Tabs and accordions
- Form interactions
- Location search
- Cart and picker state
- Mobile navigation if its state is client-side

Every interactive subtree should use the smallest practical `"use client"` boundary.

## 11. State Strategy

State will follow this order:

1. Local component state
2. Feature custom hooks
3. Context only for a genuinely shared feature state
4. External state libraries only if a future requirement proves necessary

Likely shared frontend state:

- Selected location/fulfillment selection
- Cached cart state synchronized with the API
- Authenticated user/session presentation from the backend

These contexts should remain independent and avoid storing derived values that can be calculated from source state.

## 12. Assets and Images

Use Next.js `Image` for local or licensed images. Do not copy brand-owned reference assets into the project without permission.

Initial implementation assets may be clearly marked placeholders or original substitutes. Asset dimensions and source files should be documented in feature documentation.

## 13. Implementation Sequence

### Phase 1: Foundation

1. Replace starter metadata and visual defaults.
2. Add design tokens and base typography.
3. Add generic Button, Input, Card, and Dialog primitives.
4. Add shared Header, MobileNavigation, Footer, and page shell.

**Dependency:** no feature implementation should begin before the shell is stable.

### Phase 2: Homepage

1. Define the homepage content API/service contract.
2. Implement carousel and crowd-favorite sections.
3. Add pickup/delivery entry UI.
4. Add promotional cards and privacy dialog.
5. Verify desktop/mobile routes and interactions.

### Phase 3: Menu (implemented)

1. Defined menu types and mock data.
2. Implemented the menu service and the full-menu section query.
3. Implemented menu category cards.
4. Implemented the single-page section route, sticky navigator, scroll-spy, and
   deep links.
5. Implemented the route-backed product modal with a standalone fallback, plus
   the minimal bundle route.

### Phase 4: Restaurant Discovery

1. Define location and restaurant API response types.
2. Implement the frontend service adapter for search and nearby results.
3. Implement location modal/page.
4. Implement pickup/delivery switching and selected-location state.
5. Connect menu and offers to callback URLs.

### Phase 5: Offers

1. Define offer API response and validation types.
2. Implement offers page and promo-code entry.
3. Implement offer detail/landing behavior.
4. Route offer actions through the location selector.

### Phase 6: Cart

1. Define cart, quote, and totals API types.
2. Implement cart API service and `useCart`.
3. Implement empty and populated bag states.
4. Implement quantity controls and fulfillment summary.
5. Connect checkout UI to the backend order/payment lifecycle and secure
   provider flow defined in the checkout contract.

### Phase 7: Authentication and Rewards Integration

1. Implement rewards promotional and FAQ UI.
2. Integrate sign-up, sign-in, session, and account UI with the backend-owned
   identity contract.
3. Integrate points, reward eligibility, and redemption with backend services.
4. Enforce authorization in the backend; represent session state in the UI.

### Phase 8: Supporting Pages

1. FAQ and support
2. Company and Our Story
3. Gift cards
4. Foundation
5. Nutrition and allergen
6. Legal and policy pages

### Phase 9: CMS Administration

1. Define CMS domain types and content models.
2. Implement the CMS route shell and navigation.
3. Implement product/category management.
4. Implement product combination and price configuration UI.
5. Implement promotion and availability management.
6. Implement image/media selection using mock or provided assets.
7. Connect CMS writes to authenticated and authorized backend APIs.

### Phase 10: Tracking and Recommendations

1. Define order status and recommendation types.
2. Implement the order timeline from the tracking API.
3. Implement recommendation cards and ranking presentation.
4. Keep tracking and recommendation data behind typed backend service
   contracts.

### Phase 11: Deployment and Verification

1. Run lint and production build checks.
2. Verify storefront and CMS routes in the browser.
3. Capture desktop, tablet, and mobile screenshots.
4. Document environment and deployment requirements.
5. Record server, monitoring, and production-cost decisions for operations.

## 14. Feature Verification

For each feature, verify:

- Route loads
- Empty and populated states
- Desktop and mobile layouts
- Keyboard and focus behavior
- Relevant interactions
- Reference visual consistency
- No unintended console errors

Store local comparison screenshots under `screenshots/local/`.

## 15. Frontend/Backend Integration

Feature services expose typed asynchronous operations and domain models. UI
components depend on those services, not direct endpoint calls or mock-data
imports. API boundaries, authentication, payment safety, and provider
decisions are defined in [`system-integration.md`](./system-integration.md).

Authentication, authorization, catalog/pricing, cart, order placement,
payment orchestration, rewards, tracking, and CMS are part of the target
integration. Provider-specific implementations require an approved provider
and documented workflow.

## 16. Unresolved Decisions

- Exact Crunchicks brand hex values
- Exact reference font license and availability
- Final desktop/tablet breakpoints
- Item-specific product customization fields
- Restaurant result data source and geolocation behavior
- Cart persistence mechanism
- Reward redemption eligibility and point state
- Scope and content for supporting legal and company routes
- Payment provider and backend checkout contract
- CMS authentication, roles, permissions, and audit requirements
- CMS content ownership and publishing workflow
- Product combination and pricing rules supplied by the business
- Real product descriptions and licensed product image inventory
- Deployment platform and environment configuration
- Monitoring stack and production support owner
- Recommendation ranking rules and personalization source

## 17. Remaining Exclusions and Decisions

- Catering routes and catering UI
- Raw card-data handling by the application
- Choosing identity, payment, geocoding, or fulfillment providers without
  project-owner approval
- Production credentials, live provider side effects, and deployment settings
  before the required operational decisions are documented
- Business rules not verified from Crunchicks or approved by the business

