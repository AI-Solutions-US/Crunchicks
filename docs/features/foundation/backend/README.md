# Backend Foundation

## Status

Phase 0 local platform foundation is implemented for the backend: the FastAPI
app runs in a non-root Docker image, local Compose provides the API with a
persistent local D1 (SQLite) volume, configuration comes from environment
variables, health/readiness checks exist, and the schema is applied by explicit
versioned SQL migrations. Cloudflare D1 replaced MongoDB as the provider on
2026-12-13; see [`database/README.md`](./database/README.md).

Phase 0 frontend environment configuration, the shared API adapter, and
loading/error presentation are recorded in
[`../frontend/README.md`](../frontend/README.md). Feature APIs are implemented
only after their feature contract is approved; the Phase 1 restaurant and menu
read APIs exist.

## Runtime and local services

- FastAPI application: [`backend/app/main.py`](../../../../backend/app/main.py)
- Settings: [`backend/app/core/config.py`](../../../../backend/app/core/config.py)
- D1 adapter (local SQLite / remote HTTP): [`backend/app/db/d1.py`](../../../../backend/app/db/d1.py)
- Migrations: [`backend/migrations/`](../../../../backend/migrations/) and [`app/db/migrations.py`](../../../../backend/app/db/migrations.py)
- Local Compose: [`backend/docker-compose.yml`](../../../../backend/docker-compose.yml)
- Container image: [`backend/Dockerfile`](../../../../backend/Dockerfile)

`/health` reports process liveness. `/ready` runs `SELECT 1` on D1 and returns `503`
with the shared error envelope when the database is unavailable. Both are
infrastructure endpoints outside `/api/v1`.

## API versioning and OpenAPI

- Application endpoints mount below `/api/v1` through
  [`app/api/v1/router.py`](../../../../backend/app/api/v1/router.py). Feature
  routers must attach to `api_router`; do not create additional top-level API
  prefixes.
- The generated OpenAPI document is served at `/openapi.json` and the interactive
  documentation at `/docs`. The OpenAPI contract, not hand-written frontend
  types, is canonical.
- JSON request/response fields use camelCase to match the existing TypeScript
  types. Python schemas use snake_case attributes with explicit serialization
  aliases where the names differ.
- Phase 1 restaurant and menu read endpoints are mounted under `/api/v1`.

## Error contract

Every handled error uses one envelope:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Request validation failed.",
    "requestId": "5f6c0f6f2d7d4a52a63f5f1f0e7a8b11",
    "details": [
      {
        "code": "missing",
        "field": "body.name",
        "message": "Field required"
      }
    ]
  }
}
```

- `code` is a stable machine-readable code. HTTP-derived codes currently
  include `bad_request`, `unauthorized`, `forbidden`, `not_found`,
  `method_not_allowed`, `conflict`, `unprocessable_entity`,
  `too_many_requests`, and `service_unavailable`.
- `validation_error` is used for request-body, path, and query validation.
- `internal_error` is returned for unexpected failures. Internal exception text
  and stack traces are logged server-side and never returned.
- `details` is empty for non-validation errors.
- Error responses are marked `Cache-Control: no-store`.
- `requestId` matches the `X-Request-ID` response header.

Feature services raise `ApplicationError` (or future subclasses) for expected
failures that need their own status and code. The shared handlers live in
[`app/api/errors.py`](../../../../backend/app/api/errors.py).

## Request IDs and logging

- A safe incoming `X-Request-ID` value (1-64 characters: letters, digits,
  `.`, `_`, `-`) is propagated. Otherwise the API generates a UUID4 hex ID.
- The response includes `X-Request-ID`; logs and error bodies use the same
  value.
- Application loggers are configured under the `app` logger with the configured
  level. Requests are logged with method, path, status, duration, and request
  ID. Query strings and bodies are not logged to avoid leaking sensitive data.
- Configure the level with `CRUNCHICKS_LOG_LEVEL` (`DEBUG`, `INFO`, `WARNING`,
  `ERROR`, `CRITICAL`).

## CORS

- `CRUNCHICKS_CORS_ORIGINS` is a JSON array of explicit trusted origins, for
  example `["http://localhost:3000"]`. It defaults to empty, which disables
  cross-origin browser access.
- `CRUNCHICKS_CORS_ALLOW_CREDENTIALS` defaults to `false`. A wildcard origin
  cannot be combined with credentials; settings validation rejects it.
- Allowed methods are GET, POST, PUT, PATCH, DELETE, and OPTIONS. Allowed
  request headers are `Authorization`, `Content-Type`, and `X-Request-ID`.
  `X-Request-ID` is exposed to browser clients.
- Update the origin list when the frontend dev origin or deployed origin
  changes. Do not use wildcard origins for credentialed requests.

## Repository ports

Persistence remains behind feature-owned repository ports, as described in the
[database implementation plan](../../../architecture/database-implementation-plan.md).

- Define a small `typing.Protocol` per feature/aggregate from approved use
  cases.
- Services depend on the port, not on SQL, table names, or row shapes.
- D1 repositories (for example `D1RestaurantRepository`) implement the port
  with parameterized SQL through `D1Database` and map rows to typed records
  explicitly. Never interpolate request values into SQL text.
- `DatabaseConnection` in
  [`app/db/ports.py`](../../../../backend/app/db/ports.py) is only the
  application lifecycle contract; it is not a generic data-access API.
- Do not add a universal CRUD/query port. Add operations when a documented
  feature workflow needs them.

## Migrations

- Versioned SQL migrations live in
  [`backend/migrations/`](../../../../backend/migrations/) as
  `NNNN_description.sql`, shared by wrangler and `python -m scripts.d1.migrate`.
- Migrations are explicit, reviewed, and idempotent through the `d1_migrations`
  tracking table. The application never creates or changes tables during
  startup.
- Never rewrite a migration that has already been applied. Add a follow-up
  migration instead.
- Test migrations against an isolated local database before applying them to
  remote D1. Do not run destructive statements against remote data.
- The schema, commands, and integrity rules are documented in
  [`database/README.md`](./database/README.md).

## Testing

Run from `backend/`:

```powershell
python -m pytest
```

- Unit/API tests use dependency overrides and fakes. Database tests use a
  temporary local D1 (SQLite) file with the real migrations; the remote HTTP
  adapter is tested with a mocked transport. No test needs Cloudflare access.
- Tests that need a real remote D1 must use the `integration` marker and an
  isolated database. They must never target production data.
- Cover success, validation, missing/forbidden resources, conflicts,
  dependency failures, error serialization, and authorization when applicable.

## Local verification

From `backend/`:

```powershell
docker compose up --build -d
docker compose exec backend python -m scripts.d1.migrate
docker compose exec backend python -m scripts.d1.seed_phase1
Invoke-WebRequest http://127.0.0.1:8000/health
Invoke-WebRequest http://127.0.0.1:8000/ready
docker compose down
```

Compose stores the local D1 SQLite file on the `d1-data` volume and mounts the
menu seed draft read-only at `/seed`. `/ready` returns `503` until the
migration has been applied and the file is readable.

Verified on 2026-12-13: the image builds, runs as uid 10001 without a `.env`,
migrates and seeds its volume, and `/ready` returns `ready`. The full Compose
command sequence above was not rerun because an older Compose container already
occupied port 8000 on the verification machine.

## Known limitations

- The identity/session policy and whether credentialed cross-origin cookies are
  required are not decided. CORS defaults to no credentials.
- The frontend API adapter, environment selector, and loading/error foundation
  are implemented in the frontend workspace; feature APIs and contract wiring
  remain outstanding.
- Production hosting, secret management, TLS, allow-listed hosts, and
  observability backends remain undecided.
- Local mode is a SQLite file, not a production topology. Remote mode uses the
  D1 HTTP API; the production hosting/access topology is undecided (see
  [`database/README.md`](./database/README.md)).
