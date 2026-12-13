
# Project: Restaurant Platform Reconstruction

## Objective

Build a full-stack restaurant platform with a Next.js frontend and a FastAPI
backend. The target includes integrated customer, ordering, payment, rewards,
tracking, and CMS workflows; distinguish this target from the current mock
frontend implementation.

Keep frontend and backend responsibilities explicit and integrate through
documented, typed API contracts.

## Project-wide Principles

- Follow existing project architecture and conventions.
- Keep implementations modular and maintainable.
- Avoid unnecessary dependencies and abstractions.
- Do not invent requirements or behavior that has not been documented.
- Distinguish observed requirements from assumptions.
- Keep authentication, authorization, pricing decisions, order placement,
  payment orchestration, rewards, and external-provider side effects on the
  backend. The frontend must not contain secrets or collect raw card data.
- Implement provider-specific behavior only after its provider, credentials,
  environment, and business rules are documented.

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

   Database design and migration notes belong in:

   docs/features/{feature-name}/backend/database/

7. Implement in small, verifiable steps.
8. Test the affected functionality.
9. Update the documentation when implementation decisions or behavior change.

For integrated features, maintain both frontend behavior documentation and a
backend API/domain contract. Add database design and migration notes when the
feature persists data. Frontend-only documentation is appropriate only for
features that have no backend responsibility.

## Documentation Principles

- Document decisions that affect future implementation.
- Avoid duplicating information across documents.
- Keep documentation aligned with the actual code.
- Record unresolved questions and assumptions explicitly.