
# Project: Restaurant Platform Reconstruction

## Objective

Make a restaurant platform that includes:

- Restaurant discovery and browsing
- Food menus and item details
- Cart and ordering workflows
- Delivery and order tracking interfaces
- Customer-facing pages
- Restaurant management CMS
- Administrative CMS

Keep the architecture ready for future backend integration.

## Project-wide Principles

- Follow existing project architecture and conventions.
- Keep implementations modular and maintainable.
- Avoid unnecessary dependencies and abstractions.
- Do not invent requirements or behavior that has not been documented.
- Distinguish observed requirements from assumptions.
- Do not introduce real payment processing, authentication, or external
  side effects in the frontend-only implementation.

## Feature Workflow

For every feature, bug fix, or behavior change:

1. Understand the requirement and inspect the existing implementation.
2. Create an implementation plan before making changes.
3. Identify the affected frontend and backend responsibilities.
4. Maintain feature documentation under:

   docs/features/{feature-name}/

5. Store frontend documentation in:

   docs/features/{feature-name}/frontend/

6. Store backend documentation in:

   docs/features/{feature-name}/backend/

7. Implement in small, verifiable steps.
8. Test the affected functionality.
9. Update the documentation when implementation decisions or behavior change.

For frontend-only features, backend documentation can describe the
future API contract or be omitted when it is not relevant.

## Documentation Principles

- Document decisions that affect future implementation.
- Avoid duplicating information across documents.
- Keep documentation aligned with the actual code.
- Record unresolved questions and assumptions explicitly.