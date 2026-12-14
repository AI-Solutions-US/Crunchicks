---
name: frontend-development
description: Implements frontend features in a Next.js App Router application using TypeScript, Container-Presenter architecture, custom hooks, reusable components, mock services, and browser verification.
---

# Frontend Development Skill

## Objective

Implement maintainable, responsive frontend features that accurately
follow documented requirements and reference designs.

Follow frontend/AGENTS.md as the authoritative architecture guide.

## 1. Understand the Feature

Before writing code:

1. Read the relevant feature documentation.
2. Inspect the affected routes.
3. Inspect existing components and hooks.
4. Identify shared components that can be reused.
5. Review reference screenshots.
6. Identify the expected interactions.
7. Identify missing requirements.

Do not begin implementation based on a vague description when the
existing documentation can provide more detail.

## 2. Feature Organization

Organize feature-specific code under:

src/features/<feature-name>/

Example:

src/features/cart/
├── components/
│   ├── CartItem.tsx
│   └── CartSummary.tsx
├── containers/
│   └── CartContainer.tsx
├── presenters/
│   └── CartPresenter.tsx
├── hooks/
│   └── useCart.ts
├── services/
│   └── cartService.ts
├── data/
│   └── mockCart.ts
├── types/
│   └── cart.types.ts
└── index.ts

This is a reference structure, not a mandatory directory checklist.
Do not create empty directories.

## 3. Container-Presenter Pattern

Use the pattern when separating feature logic from UI provides a
meaningful benefit.

### Container

A container coordinates:

- Feature hooks.
- State.
- Data and service calls.
- Event handlers.
- Presenter props.

Example:

CartContainer
  ├── useCart()
  └── CartPresenter

The container should pass explicit, typed props to the presenter.

### Presenter

A presenter receives data and callbacks through props.

Example responsibilities:

- Render cart items.
- Render totals.
- Render empty state.
- Render quantity controls.
- Trigger callbacks for user actions.

The presenter should not independently fetch data or coordinate
feature-level application state.

### Avoid

- Containers containing all page JSX.
- Presenters importing feature services.
- Multiple layers that only forward props without adding value.
- Splitting every small component into separate files without a reason.

## 4. Custom Hooks

Create custom hooks for reusable stateful feature logic.

Examples:

- useCart
- useRestaurantSearch
- useMenuFilters
- useOrderTracking
- useDashboardFilters

A hook should:

- Have a clear responsibility.
- Expose the state and actions needed by its consumers.
- Avoid leaking unnecessary internal implementation details.
- Use proper TypeScript types.
- Follow React's Rules of Hooks.

Do not create hooks for trivial calculations that are better expressed
as ordinary functions.

## 5. Next.js App Router

Follow these conventions:

- Keep route files in the existing `frontend/app/` directory.
- Use layouts for shared structures.
- Use route groups to separate different application areas when useful.
- Keep Server Components as the default.
- Introduce Client Components only where interactivity requires them.
- Keep "use client" boundaries as small as practical.
- Do not call React hooks from Server Components.
- Do not move all page logic into client components unnecessarily.

Example route organization:

frontend/app/
├── (storefront)/
│   ├── page.tsx
│   ├── restaurants/
│   ├── menu/
│   └── cart/
│
├── (customer)/
│   └── orders/
│
├── (restaurant-cms)/
│   └── dashboard/
│
└── (admin-cms)/
    └── dashboard/

Use route groups to organize layouts without adding URL segments.

## 6. API Services and Mock Data

The project target includes a real FastAPI backend. Inspect the current feature
contract before deciding whether a route is still mock-only or is ready for API
integration.

Keep data access in typed feature services/API adapters rather than components.

Example:

src/features/restaurants/
├── data/
│   └── mockRestaurants.ts
├── services/
│   └── restaurantService.ts
└── types/
    └── restaurant.types.ts

Use service functions to provide a consistent data access interface and map
API responses into feature types.

Example responsibilities:

- getRestaurants()
- getRestaurantById(id)
- getRestaurantMenu(id)
- searchRestaurants(query)

Use realistic, typed mock data only for tests or explicitly selected demo
states. Do not silently use it as a production fallback when an API fails.

Keep the service contract suitable for future API integration.

Do not present mock operations as completed production operations. Never put
secrets in browser code or send raw payment-card data to the application API.

## 7. Component Reuse

Use three levels of components:

### UI Components

Generic building blocks:

- Button
- Input
- Dialog
- Dropdown
- Badge
- Card
- Table

### Shared Components

Reusable application-level components:

- Navbar
- Footer
- DashboardSidebar
- PageHeader
- EmptyState

### Feature Components

Components specific to a feature:

- RestaurantCard
- MenuItemCard
- CartItem
- OrderTimeline

Avoid moving feature-specific components into shared directories
without a genuine reuse requirement.

## 8. State Management

Choose the simplest state mechanism that satisfies the requirements.

- Local UI state: useState.
- Shared feature state: custom hooks and appropriate context when needed.
- Derived values: calculate from existing state.
- Cross-feature state: introduce a shared state solution only when necessary.

Do not introduce a global state library by default.

Keep cart quantities, selected options, filters, and order state
consistent across their relevant components.

## 9. Styling and Responsive Design

- Follow the documented reference design system.
- Reuse existing Tailwind classes and design tokens.
- Keep responsive behavior intentional.
- Avoid arbitrary styling inconsistencies.
- Use semantic HTML.
- Provide keyboard-accessible controls.
- Maintain visible focus states.

## 10. Implementation Sequence

For each feature:

1. Create or update the implementation plan.
2. Define the TypeScript types.
3. Create mock data when required.
4. Implement the service interface.
5. Implement feature hooks.
6. Implement presenter components.
7. Implement the container.
8. Connect the feature to the route.
9. Verify interactions.
10. Verify responsive behavior.
11. Update feature documentation.

This sequence is a guideline. Adjust it when a feature is simpler
or when an existing architecture makes another order more appropriate.

## 11. Verification

Use the installed Playwright CLI skill.

Verify:

- Route loads successfully.
- Layout matches the reference.
- Important interactions work.
- Empty and populated states render correctly.
- Forms and controls behave correctly.
- Mobile and desktop layouts work.
- No unexpected console errors occur.

Capture local screenshots under:

screenshots/local/

Compare against corresponding reference screenshots.

## 12. Completion

Before reporting completion:

- Run relevant checks.
- Inspect changed files.
- Verify the affected route.
- Update documentation.
- Report incomplete requirements and known limitations.

Do not claim that a feature is visually identical unless it has
actually been compared and verified.
