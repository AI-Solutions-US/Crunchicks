
# Frontend Engineering Guidelines

The authoritative implementation architecture is documented in:

- `../docs/architecture/frontend-architecture.md`
- `../docs/implementation-plan.md`
- `../docs/reference/`

Read those documents before implementing a feature. Do not invent
requirements or behavior that is not supported by project documentation.

## Technology Stack

- Next.js 16 App Router
- React 19
- TypeScript with strict mode
- Tailwind CSS 4
- React Hooks
- Container-Presenter pattern only when it provides meaningful separation
- Typed mock data and mock service functions

Use existing dependencies and versions. Do not upgrade dependencies or add
a UI/state library without justification.

## Current Project Structure

Keep Next.js route files in the existing `app/` directory:

```text
frontend/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── menu/
│   ├── store-locator/
│   ├── offers/
│   ├── rewards/
│   ├── signup/
│   └── cart/
├── src/
│   ├── components/
│   │   ├── ui/
│   │   └── shared/
│   ├── features/
│   │   ├── home/
│   │   ├── restaurants/
│   │   ├── menu/
│   │   ├── offers/
│   │   ├── rewards/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── tracking/
│   │   ├── recommendations/
│   │   └── cms/
│   ├── hooks/
│   ├── lib/
│   ├── services/
│   ├── types/
│   └── data/
├── public/
└── package.json
```

Create directories only when they contain implemented files. Do not create
empty placeholder directories or move the existing `app/` directory.

Route groups may be introduced later if separate storefront, customer,
restaurant-CMS, or admin-CMS layouts are required. Catering routes are outside
the current scope. CMS interfaces may be added as frontend route shells, but
their backend services and server-side authorization are part of the full-stack
target. Do not treat the current mock CMS actions as persistent or authorized.

## Feature Structure

Organize feature code under `src/features/<feature-name>/`.

Use only the folders needed for the feature:

```text
src/features/menu/
├── components/
├── containers/
├── presenters/
├── hooks/
├── services/
├── data/
├── types/
└── index.ts
```

Do not split trivial components or small interactions into unnecessary
layers.

## Container-Presenter Pattern

Use containers to coordinate feature hooks, state, services, loading, empty,
and error handling.

Pass explicit typed props and callbacks to presenters.

Use presenters to render UI from props. Presenters must not fetch data or
coordinate feature-level application state.

Route containers may be thin async Server Components that call typed mock
services and pass data to presenters.

## React and Next.js

- Use Server Components by default.
- Use Client Components only for browser APIs or interactivity.
- Keep `"use client"` boundaries as small as practical.
- Keep route files focused on routing and page composition.
- Never call React hooks from Server Components.
- Follow the Rules of Hooks.
- Use layouts and route groups only where they provide a real shared layout.
- The package alias `@/*` maps to the `frontend/` directory.

## Shared Components

Generic UI components belong in `src/components/ui/`:

- Button
- Input
- Card
- Badge
- Dialog
- Tabs
- Form controls

Application-level reusable components belong in
`src/components/shared/`:

- Header
- Mobile navigation
- Footer
- Location prompt
- Page container
- Empty state

Feature-specific cards and sections remain under the relevant feature.

## Custom Hooks

Create hooks only for meaningful stateful feature logic, such as:

- `useCarousel`
- `useLocationSelection`
- `useMenuFilters`
- `useProductCustomization`
- `useOffers`
- `useCart`
- `useSignupModal`

Do not create hooks for trivial calculations or simple derived values.

## API Services and Mock Data

- Route production data access through typed feature services/API adapters; do
  not call endpoints directly from presenters or UI components.
- Follow the FastAPI/OpenAPI contracts documented under
  `../docs/architecture/` and `../docs/features/<feature-name>/backend/`.
- Keep mock fixtures separate from production services and use them only for
  tests, explicitly selected demo states, or local development fixtures.
- Surface production API failures as loading, empty, or error states; never
  silently fall back to success-shaped mock data.
- Keep public API base URLs in environment configuration. Never expose
  credentials, private keys, payment secrets, or authorization decisions in
  browser code.
- The frontend may collect a payment-provider token through an approved secure
  provider component, but must never read or transmit raw card data through
  application code.

Use feature service responsibilities similar to:

- `getMenuCategories()`
- `getMenuSection(sectionId)`
- `getMenuProduct(productId)`
- `getOffers()`
- `getRestaurants(query)`
- `getCart()`

## State Management

Use state in this order:

1. Local component state
2. Feature custom hooks
3. Context for genuinely shared feature state
4. External state libraries only if a future requirement proves necessary

Likely shared state includes selected location and cart state. Avoid storing
derived values that can be calculated from existing state.

## Styling and Design

- Use Tailwind CSS and existing project configuration.
- Follow `../docs/reference/design-system.md`.
- Add semantic design tokens for brand surfaces, text, borders, and states.
- Do not invent exact brand colors or font metrics that have not been
  measured or documented.
- Prefer composition and explicit TypeScript props.
- Build responsive and keyboard-accessible interfaces.
- Keep visible focus states.
- Avoid arbitrary styling and unnecessary dependencies.
- Use Next.js `Image` for local or licensed images only.
- Do not copy protected Crunchicks brand assets without permission.

The exact brand hex values, licensed `Chicken Sans` availability, and custom
desktop/tablet breakpoints remain unresolved. Preserve the existing Tailwind
breakpoint set until a verified requirement exists.

## Implementation Sequence

Implement features in this order unless a dependency requires a change:

1. Foundation shell and design tokens
2. Header, mobile navigation, footer, and homepage
3. Menu categories and section routes
4. Product picker and bundle UI
5. Restaurant/location discovery
6. Offers
7. Cart and checkout summary
8. Rewards and authentication integration
9. Supporting customer pages

Before implementation:

- Read the relevant feature documentation.
- Inspect existing components and routes.
- Review reference screenshots.
- Identify missing requirements.
- Create a small feature implementation plan.

## Testing and Verification

- Run the relevant `npm run lint` and `npm run build` checks.
- Verify affected routes and interactions in the browser.
- Check desktop and mobile layouts.
- Verify loading, empty, populated, and error states where applicable.
- Use Playwright CLI for browser verification.
- Compare against the screenshots in `../screenshots/reference/`.
- Store local comparison screenshots in `../screenshots/local/`.

## Documentation

Maintain feature documentation under:

`../docs/features/<feature-name>/frontend/`

For integrated features, also maintain backend API/domain documentation under:

`../docs/features/<feature-name>/backend/`

Coordinate API shapes and persistence notes with the Backend Agent and Database
Agent rather than duplicating contracts in frontend-only documents.

Document:

- Component structure and responsibilities
- Container-presenter decisions
- Hooks and state
- Types and frontend service/API contracts
- Interactions and empty states
- Responsive behavior
- Known limitations

Update documentation when implementation behavior changes.

## Frontend Boundaries

- The frontend integrates with backend services; it does not implement backend
  business rules, database access, authorization, payment processing, or
  fulfillment directly.
- Authentication/session handling, checkout, order submission, rewards, and
  CMS actions must use the documented backend/provider contracts.
- Do not put secrets or private credentials in client bundles, localStorage, or
  source control. Do not submit raw card data to the application API.
- Catering remains out of scope unless separately approved.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->


<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
