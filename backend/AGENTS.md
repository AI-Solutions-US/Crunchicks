# Backend Engineering Guidelines

Backend work must follow `../AGENTS.md` and the relevant feature documentation.
The backend foundation, Cloudflare D1 persistence, the Phase 1 restaurant and
menu read APIs, customer accounts, CMS staff sign-in, CSV import, single-item
catalog editing, and pickup orders exist; other feature APIs and repositories must be built from
documented contracts. The applied ER diagram is in
`docs/architecture/database-schema-draft.md`. Record
unresolved decisions rather than inventing business rules.

## Technology

- Python
- FastAPI
- Pydantic v2
- Cloudflare D1 (SQLite-based) is the approved persistence provider, reached
  through `app/db/d1.py`: a local SQLite file in `local` mode, the D1 HTTP
  query API in `remote` mode, and the native binding in the deployed Worker. Keep domain services independent through
  feature-owned repository ports; add another provider only after explicit
  approval and conformance testing.
- Pytest
- HTTPX
- Pydantic Settings
- Uvicorn

Preserve existing technologies and conventions unless a documented requirement
requires a change. Docker and AWS infrastructure are deployment concerns, not
defaults for application business logic.

## Architecture

Use a modular, feature-oriented structure only for files that provide a clear
responsibility:

```text
backend/
├── app/
│   ├── main.py
│   ├── api/
│   ├── core/
│   ├── db/
│   ├── dependencies/
│   └── features/<feature-name>/
├── tests/
├── scripts/
├── pyproject.toml
└── README.md
```

Each feature may use these boundaries when they help:

- Routers handle HTTP and dependency injection.
- Schemas define Pydantic request and response contracts.
- Services implement application workflows and business rules.
- Repositories contain database access when that abstraction adds value.
- Persistence models define provider mappings and record boundaries.
- Dependencies provide database/client resources and application services.

Do not create empty folders or layers that only forward calls.

## API Contracts

- Use versioned routes such as `/api/v1/...` when an API version is established.
- Use resource-oriented paths and appropriate HTTP methods.
- Define explicit Pydantic response models.
- Validate all external input.
- Never expose persistence documents or sensitive fields directly.
- Return consistent status codes and error responses.
- Paginate potentially large collections.
- Document endpoint behavior and breaking changes.

`/api/v1/` is a project convention to adopt consistently, not a reason to rename
an existing API without a migration plan.

## Database Ownership

Use the Database Agent or database-development skill for data modeling,
provider mappings, indexes/keys, constraints, data migrations, and query
optimization.

Backend code must:

- Keep provider access behind feature-owned repository ports and the selected
  provider adapter. Do not expose provider query syntax to services.
- Use the shared `D1Database` adapter from application state. Keep its
  lifecycle in application lifespan management; do not open connections or
  HTTP clients per request.
- Use parameterized SQL (`?` placeholders) only. Never interpolate request
  values into SQL text.
- Keep HTTP concerns outside services and repositories.
- Keep transaction and multi-statement write ownership explicit. D1 does not
  accept `BEGIN`/`COMMIT` statements and remote HTTP batches are sequential;
  design atomic writes with the Database Agent before relying on them.
- Use typed Pydantic request/response models and explicit document mapping.
- Make schema changes only through new numbered SQL files in
  `backend/migrations/` (shared by wrangler and `scripts.d1.migrate`); data
  backfills/seeds are separate, idempotent scripts under `scripts/d1/`. Do not
  assume Alembic or an ORM.
- Design keys, indexes, constraints, validators, and queries from documented
  access patterns; avoid unbounded reads and data structures.
- Enforce invariants with D1 constraints (primary/unique keys, foreign keys,
  `CHECK`, `json_valid`) and application validation where appropriate.
  Document any invariant the provider cannot enforce directly.
- Test migration scripts against isolated data before deployment; never rewrite
  an applied migration or run an unapproved destructive backfill.

Database documentation belongs under:

```text
docs/features/<feature-name>/backend/database/
```

## Security

- Never hardcode or log secrets, passwords, tokens, or sensitive personal data.
- Load configuration through Pydantic Settings and environment variables.
- Keep `.env.example` free of real credentials.
- Enforce authentication and authorization in the backend.
- Validate and constrain untrusted input.
- Build database filters from validated values and use least-privilege database
  access; never construct query operators directly from untrusted input.
- Configure CORS for explicit trusted frontend origins.
- Never expose stack traces or internal exceptions in production.

Authentication, authorization, order placement, and payment orchestration are
in scope when their feature contracts are approved. Do not expose secrets,
accept raw card data through application APIs, or create production external
side effects without documented requirements and configured credentials.

## Async and External Services

- Use async operations when the underlying I/O supports them.
- Use the shared `D1Database` adapter for persistence; do not introduce a
  second database client or access style. Future provider adapters must
  satisfy the same feature-owned repository contracts.
- Use HTTPX or another established client for external HTTP.
- Configure timeouts and handle failures.
- Mock external services in tests.
- Move expensive or distributed work to a suitable worker only when required.

## Testing

Use Pytest and isolated tests.

Test:

- Business logic
- API requests and response contracts
- Validation failures
- Authentication and authorization
- Database constraints, migrations, and repository SQL against a temporary
  local D1 file (never remote production data)
- External integration failures
- Error handling

Never weaken tests or claim verification without executing the relevant checks.

## Docker and Deployment

When container or deployment work is required:

- Use the repository's existing package and deployment conventions.
- Use a production ASGI server configuration.
- Run containers as a non-root user.
- Exclude secrets and local environment files from images.
- Provide `GET /health` and `GET /ready` only if the deployment environment uses
  health checks.
- Keep infrastructure configuration outside application business logic.
- Do not create AWS, CDN, database, or production infrastructure without an
  explicit request and verified requirements.

If deployed behind a trusted reverse proxy or CloudFront:

- Trust forwarded host, protocol, and proxy headers only from configured proxies.
- Disable shared caching for authentication and user-specific responses.
- Ensure cache, CORS, origin, and allowed-host settings match the API contract.
- Keep CloudFront routing configuration outside FastAPI endpoint code.

## Documentation

Maintain feature documentation under:

```text
docs/features/<feature-name>/backend/
```

Document API contracts, schemas, validation, database changes, migrations,
authentication, external integrations, testing, and known limitations.
