---
name: backend-development
description: FastAPI implementation procedures covering project inspection, API contracts, services, validation, testing, and verification.
---

# Backend Development Skill

## Purpose

Implement maintainable FastAPI features without inventing requirements or
introducing unsupported infrastructure.

Follow `backend/AGENTS.md`, `AGENTS.md`, and the relevant feature
documentation.

## Inspection

Before changing code:

1. Inspect the existing backend structure and entry point.
2. Review router registration and dependency setup.
3. Inspect existing schemas, services, repositories, and models.
4. Read the D1 adapter (`app/db/d1.py`), record-model, SQL migration, and
   seed conventions (`docs/features/foundation/backend/database/README.md`).
5. Inspect authentication, configuration, testing, and error handling.
6. Read the relevant frontend and backend feature documentation.

Reuse existing patterns. Do not create a second database client or adapter,
API style, or service hierarchy for a feature.

## Implementation Workflow

For a new feature:

1. Identify operations and HTTP methods.
2. Define request and response schemas.
3. Identify dependencies, transactions, and business rules.
4. Implement focused service logic.
5. Implement thin router handlers.
6. Register the router.
7. Add numbered SQL migrations or backfills through the Database Agent or
   database-development skill.
8. Write tests.
9. Update feature documentation.

## FastAPI Structure

Use only meaningful modules:

```text
app/
├── main.py
├── api/v1/
├── core/
├── db/
├── dependencies/
└── features/<feature-name>/
```

Keep route handlers thin. Inject application services and the database
resources they need.
Raise application exceptions and translate them centrally when appropriate.

The shared `D1Database` adapter is async (local SQLite calls run off the event
loop; remote calls use HTTPX). Await it from async routes and services; do not
call blocking database code directly from async handlers.

## Pydantic Schemas

- Separate create, update, and response schemas.
- Use Pydantic v2 constraints and explicit types.
- Avoid optional fields unless omission is meaningful.
- Never expose passwords or sensitive database fields.
- Map database rows and decoded JSON columns to API response schemas
  explicitly; do not expose raw rows or assume ORM serialization.

Example:

```python
class UserResponse(BaseModel):
    id: str
    email: str
```

Choose and document one public ID representation; Phase 1 tables use string
primary keys that are also the public IDs. Money is stored as exact decimal
text; never convert it through floating point.

## Services and Repositories

Services own application workflows and business rules. They should not depend
on `Request`, `Response`, or route-specific exceptions.

Repositories are appropriate only when database access already uses or benefits
from that abstraction. Keep persistence code out of routers and avoid wrappers
that duplicate database calls.

## Dependencies

Use FastAPI dependencies for:

- The shared `D1Database` adapter from application state
- Authenticated users
- Authorization checks
- Shared services
- External clients

The application-scoped `D1Database` is opened and closed in the application
lifespan; inject it through the existing dependency rather than opening
connections or HTTP clients per request. Use parameterized SQL (`?`
placeholders) only.

## Authentication and Security

- Inspect existing authentication before adding one.
- Enforce authorization in the backend.
- Never trust a frontend user or role claim.
- Never store plaintext passwords or hardcode secrets.
- Validate resource ownership.
- Never expose internal exceptions or stack traces.

## Error Handling

Map expected validation, missing-resource, authorization, conflict, and
integration failures to consistent HTTP responses. Log unexpected failures
without credentials or sensitive data.

## External Integrations

- Keep provider logic outside routers.
- Configure request and response timeouts.
- Validate provider responses.
- Retry only operations that are safe to repeat.
- Mock external calls in tests.

## Async Operations

Use async operations only when supported by the `D1Database` adapter and other
I/O clients. Follow one established database access pattern; do not add
async wrappers around blocking code or use background tasks for workloads that
require durable execution.

## Testing

Use Pytest and HTTPX.

Test:

- Successful requests
- Invalid payloads
- Missing and forbidden resources
- Business-rule violations
- Database constraint (`CHECK`, foreign key, uniqueness) conflicts
- External failures
- Response serialization
- Authentication and authorization

Use dependency overrides and an isolated temporary local D1 (SQLite) database;
never test against remote D1, production services, or production data.

## Verification

Before completion:

1. Run relevant formatting and lint checks.
2. Run focused tests, then broader tests when affected.
3. Verify endpoint contracts and database interactions.
4. Check authorization and error paths.
5. Update frontend and backend documentation.
6. Report actual commands and outcomes.

Never claim completion or passing tests without execution evidence.
