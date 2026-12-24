# Foundation Frontend

## Scope

The foundation provides the shared storefront shell used by all features.

## Related documents

- [`ui-refinements.md`](./ui-refinements.md): hover/selected states, Google
  Material icon migration, radius scale, and stacked-button spacing

## Phase 0 API foundation

Phase 0 adds environment-configured API access, an explicit mock/API data-source
switch, and shared loading/error presentation. No feature API contract exists
yet, so every current feature service remains explicitly mock-backed.

- [`frontend/.env.example`](../../../../frontend/.env.example): committed
  placeholders for local configuration.
- [`frontend/src/lib/config/environment.ts`](../../../../frontend/src/lib/config/environment.ts):
  reads and validates `NEXT_PUBLIC_API_BASE_URL` and
  `NEXT_PUBLIC_DATA_SOURCE`.
- [`frontend/src/lib/api/client.ts`](../../../../frontend/src/lib/api/client.ts):
  shared typed request adapter used by feature services.
- [`frontend/src/lib/api/errors.ts`](../../../../frontend/src/lib/api/errors.ts):
  `ApiError` and parsing for the backend error envelope.
- [`frontend/src/lib/api/dataSource.ts`](../../../../frontend/src/lib/api/dataSource.ts):
  explicit mock-mode guard (`mockService`) and
  `DataSourceNotConfiguredError`.

### Environment variables

| Variable | Values | Default | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | absolute `http(s)` origin, or a path beginning with `/` | unset | Public API origin used by the shared adapter. Do not store secrets. |
| `NEXT_PUBLIC_DATA_SOURCE` | `mock` or `api` | `mock` | Selects the explicit demo fixtures or API-backed services. |

`NEXT_PUBLIC_*` values are inlined at build time. A relative base URL is only
supported in the browser; server-side reads require an absolute API origin.

### Data source selection

Feature services branch on `getDataSource()`. In `mock` mode they call
`mockService(operation, loader)` and return the demo fixtures. In `api` mode:

- Phase 1 services (restaurants, menu, product customization) call
  `apiRequest` and map API types to the existing UI types. See the
  restaurants, store-locator, menu, and order-customization frontend READMEs.
- The homepage uses explicitly frontend-owned static content (no homepage
  contract exists).
- Services without a contract still throw `DataSourceNotConfiguredError`.
  Server-only ones used by statically prerendered routes (offers, CMS) use
  `serverMockService` (`src/lib/api/serverMockService.ts`), which calls
  `connection()` first in API mode so `next build` succeeds and the error is
  raised at request time through `app/error.tsx`. Mock mode is unchanged.

Mock data is never used as a silent fallback for a failed or unimplemented API
request.

Feature service files remain the data boundary; presenters and UI components do
not import mock fixtures or call `fetch` directly.

### Shared adapter behavior

`apiRequest<T>()`:

- Joins the configured base URL and request path, with optional query values.
- Sends `Accept: application/json` and JSON bodies with
  `Content-Type: application/json`.
- Tries a read (`GET`) once more after a network failure, a timeout, or an
  HTTP 5xx answer. The first try is given up after 5 seconds. Requests that
  change data are never repeated.
- Uses a 10-second default timeout and supports caller-provided `AbortSignal`,
  timeout, `cache`, and `credentials` options.
- Defaults to `cache: "no-store"`; callers must opt into caching when a
  contract supports it.
- Parses the backend error envelope into `ApiError` with `code`, `status`,
  `requestId`, and `details`.
- Maps non-envelope responses to stable HTTP-derived codes and reports
  `invalid_response`, `request_timeout`, `request_aborted`, and `network_error`
  explicitly.

The adapter does not currently send cross-origin credentials by default. The
session/cookie topology remains an open decision in
[`system-integration.md`](../../../architecture/system-integration.md).

## Loading and error states

- [`LoadingState`](../../../../frontend/src/components/ui/LoadingState.tsx) and
  [`ErrorState`](../../../../frontend/src/components/ui/ErrorState.tsx) are
  shared UI components with accessible `status`/`alert` roles.
- [`app/loading.tsx`](../../../../frontend/app/loading.tsx) provides the
  route-level loading fallback.
- [`app/error.tsx`](../../../../frontend/app/error.tsx) is the root error
  boundary. It logs the error, renders a safe message, exposes the API
  `requestId` or server digest as a reference, and retries via Next.js
  `retry()`.
- Existing menu, store-locator, order, and bundle Suspense fallbacks use the
  shared `LoadingState` for consistent presentation.

## Components

- `Header`: hamburger trigger, desktop Menu/Restaurants/Offers navigation,
  centered original text wordmark, rewards link, sign-up link, and bag entry.
- `HeaderNav`: active-route desktop navigation. It uses `usePathname` and is
  wrapped in `Suspense` inside `Header`.
- `BrandMark`: original text-based "Crunchicks" wordmark.
  It does not reuse licensed logo artwork.
- `Sidebar`: responsive navigation drawer with rewards, account, restaurant,
  support, utility, and legal links.
- `MobileNavigation`: fixed mobile navigation for Home, Offers, Menu,
  Rewards, and Bag, with active-route styling.
- `LocationBanner`: reusable dark wood location prompt with a restaurant link.
- `Footer`: shared supporting and legal navigation.
- `Icon`: shared inline SVG icon set using filled Google Material Symbols
  paths. The original API (`name`, `className`, `strokeWidth`) is unchanged;
  `strokeWidth` is accepted for compatibility but unused by filled paths.
  See [`ui-refinements.md`](./ui-refinements.md).
- `Button`: primary, secondary, and ghost variants.
- `Input`: accessible text input with shared border and focus styles.
- `Card`: generic bordered content surface.
- `LoadingState`: accessible page/inline loading indicator used by route
  fallbacks.
- `ErrorState`: accessible error surface with optional reference and retry
  action.

## Styling

Tailwind CSS 4 uses semantic CSS variables for brand, wood, sun, cream, surface,
text, border, success, and error colors in `app/globals.css`. Components use
these names and no hex values. The palette is a proposal until the owner
approves it (issue #18).

| Token | Value | Use |
|---|---|---|
| `brand` | `#c2410c` | Buttons, links, wordmark. White on it is 5.2:1; it is at least 4.6:1 on white, cream, and surface |
| `brand-dark` | `#9a3412` | Hover |
| `wood`, `wood-dark` | `#3a2318`, `#2a1810` | Location bar, focus ring; from the menu boards |
| `sun` | `#ffc629` | Tags, with dark text only; from the menu boards |

Text on `brand` and `wood` is solid white, because faded white fails WCAG AA on
the orange. The staff pages share the brand color and use neutral grays.

The shell uses `Trebuchet MS` for body copy and `Segoe Script` for the
"Rewards" script accent. Licensed brand fonts are not used.

## Server and Client Boundaries

`Header` remains a Server Component. `HeaderNav`, `Sidebar`, and
`MobileNavigation` are small Client Components because they use pathname or
drawer state. Pathname consumers are wrapped in `Suspense` so prerendering
dynamic routes is not blocked.

## Routes

The root layout applies the shared header, footer, cart provider, and mobile
navigation to all routes.

## Verification

Verified on 2026-12-12:

- `npm run lint` and `npm run build` pass.
- `/`, `/menu`, `/store-locator`, `/offers`,
  `/menu/section/sandwiches`, `/menu/picker/classic-sandwich`,
  `/orders/[orderId]`, `/bag`, and `/cms` load in mock mode with no console
  errors.
- Phase 1 (2026-12-13): `npx tsc --noEmit`, `npm run lint`, and `npm run build`
  pass in mock mode and with `NEXT_PUBLIC_DATA_SOURCE=api
  NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000` (no backend running at build
  time). API-mode server rendering was smoke-tested with `next start` against a
  local stub that serves the documented restaurant/menu contract (not the real
  backend): choose-restaurant, empty-menu, unknown-restaurant, product
  not-found, unavailable-product, multi-variant picker, and `503` error-boundary
  states. The interactive store-locator click flow was not browser-tested in
  that round.
- Starting the app with `NEXT_PUBLIC_DATA_SOURCE=api` renders the visible
  `ErrorState` instead of mock content, including the operation name and error
  reference. The mock data is not used as a fallback.
- The shared adapter was checked against a local HTTP server for JSON success,
  JSON request bodies, backend error envelopes, non-envelope HTTP failures,
  invalid JSON, `204` responses, timeouts, and network failures.

Verify:

- Root route loads
- Desktop navigation is visible and marks the active route
- Mobile bottom navigation is visible and marks the active route
- Focus styles are keyboard-visible
- Sidebar opens from the hamburger control and closes from its close button,
  backdrop, or Escape key
- Header and mobile navigation appear on dynamic routes
- Footer does not overlap mobile navigation
- `lint` and `build` pass
- Loading and error surfaces remain accessible and readable at mobile widths

## Known limitations

- Only the Phase 1 restaurant and menu read contracts are consumed. Selecting
  `api` mode intentionally fails at request time for later-phase mock-backed
  services (offers, rewards, bag checkout, CMS, tracking) instead of falling
  back to fixtures.
- In production builds, server-rendered `ApiError` details are not serialized
  to the client; `app/error.tsx` shows the Next.js digest as the reference
  (the backend `requestId` is logged server-side).
- There is no automated frontend test runner; the adapter checks were executed
  manually against a local HTTP server.
- Cross-origin session cookies, CSRF handling, and the final same-origin versus
  cross-origin API topology remain undecided. The adapter defaults to
  `credentials: "same-origin"`.
- A relative `NEXT_PUBLIC_API_BASE_URL` is only usable in the browser.
  Server-side reads require an absolute API origin.
- Feature-level expected-error handling will be added with each approved
  contract; the current error boundary handles uncaught render and service
  errors.


