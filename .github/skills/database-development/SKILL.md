---
name: database-development
description: Provider-neutral database design, repository contracts, data integrity, migrations, and verification.
---

# Database Development Skill

## Purpose

Design and maintain the platform's persistence. Cloudflare D1 (SQLite-based)
is the approved provider; keep services provider-independent through
feature-owned repository contracts, and add another provider only after
explicit approval. The canonical D1 decision, local/remote access modes,
migration commands, applied schema (`0001`–`0005`), and seed are in
`docs/features/foundation/backend/database/README.md`; the applied ER diagram,
candidate tables, and known schema gaps are in
`docs/architecture/database-schema-draft.md`.

Follow `backend/AGENTS.md`, `AGENTS.md`, and the relevant feature
documentation.

## Initial Inspection

Before changing the database:

1. Inspect the `D1Database` adapter (`backend/app/db/d1.py`), its settings,
   and its lifecycle.
2. Review existing tables, JSON column shapes, constraints, indexes/keys, and
   migration history (`backend/migrations/`, tracked in `d1_migrations`).
3. Identify backend query and update patterns, including consistency needs.
4. Read feature requirements, API contracts, and persistence documentation.
5. Identify existing data compatibility, retention, and migration concerns.

Never assume a feature has no existing persistence dependencies.

## Schema Design Workflow

1. Identify access patterns, write boundaries, cardinality, ownership, and
   lifecycle.
2. Choose aggregate and table boundaries appropriate to the domain. Keep
   bounded nested data together (normalized rows or a validated JSON `TEXT`
   column) when it is read and updated together; separate independently
   managed, shared, queried, or unbounded data into its own table.
3. Define primary keys, public identifiers, required columns, versioning
   needs, and foreign keys with explicit deletion behavior.
4. Define database constraints (`NOT NULL`, `CHECK`, unique keys, foreign keys,
   `json_valid`) and application validation for invariants that span records
   or business workflows.
5. Design indexes from demonstrated filtering, sorting, and uniqueness
   requirements.
6. Plan compatibility-safe data migrations or backfills.
7. Document the design and unresolved decisions.

Avoid unbounded data structures. Denormalize only for a documented query or
consistency reason, and specify how duplicated values stay current. Define
foreign-key deletion behavior according to the owning service/domain; D1
enforces foreign keys, and the local adapter enables `PRAGMA foreign_keys = ON`
to match.

## Data Integrity and Types

- Use `CHECK`, foreign key, and unique constraints where they provide useful
  defense-in-depth; validate API input with Pydantic as well.
- Enforce required uniqueness with primary/unique keys or unique indexes and
  define case-normalization semantics explicitly.
- Use partial indexes only when their semantics are understood.
- Represent money exactly, with an explicit currency. Store amounts as
  decimal text with exactly two fraction digits (for example `10.89`), enforced
  by `CHECK` or a trigger (`0001` uses `CHECK`; `0005` adds triggers for the `0004` order columns). Never use binary floating-point (SQLite `REAL`) for authoritative
  amounts or totals.
- Store timestamps as UTC instants in one documented text format and define
  expiry semantics explicitly; D1 has no native timestamp or TTL type.
- Use version columns only when optimistic concurrency or staged migration
  needs justify them.
- Use JSON `TEXT` columns only for bounded nested data that is read with its
  row; guard each with `json_valid` and a type `CHECK`, and validate its
  internal shape in application code. Use explicit columns for anything that
  is filtered, joined, or constrained.

## Indexes and Query Performance

Create indexes from actual query patterns; every index adds write and storage
cost.

- Review existing indexes before adding or changing them.
- Choose compound index order from filters and sorting used together.
- Delete or expire data only through an approved lifecycle (D1 has no
  automatic expiry); never remove orders, audit records, or other history
  without an explicit retention rule.
- Select only needed columns, sort deterministically, and paginate lists.
- Inspect `EXPLAIN QUERY PLAN` output for performance-sensitive queries; do
  not optimize based on assumptions alone.

## Data Migrations and Backfills

Schema changes are numbered SQL files in `backend/migrations/`
(`NNNN_description.sql`), shared by `npx wrangler d1 migrations apply
crunchicks_binding --local|--remote` and `python -m scripts.d1.migrate`. An
applied migration is immutable; add a new file instead. Do not put
`BEGIN`/`COMMIT` in migration files. Data seeds and backfills are separate,
reviewed, idempotent scripts under `backend/scripts/d1/`.

For each migration:

1. Define preconditions, affected tables, expected row counts, and
   compatibility with deployed application versions.
2. Make the operation resumable/idempotent where practical and bound large
   batches.
3. Test on an isolated local D1/SQLite database with representative data,
   including already-migrated and malformed records, before applying it to
   remote D1.
4. Define verification queries and a rollback or forward-recovery strategy.
5. Document execution requirements and whether production approval/backup is
   required.

Never rewrite migration history, run destructive statements or backfills
against remote D1 without explicit approval, or claim a migration succeeded
without executing it.

## Atomicity and Concurrency

- Prefer single-statement atomic updates when they satisfy the domain
  invariant.
- Use optimistic concurrency or atomic conditional updates
  (`UPDATE ... WHERE version = ?`) to prevent lost updates and duplicate
  processing where needed.
- D1 rejects explicit `BEGIN`/`COMMIT`, and remote HTTP batches run
  sequentially, not atomically. Design any multi-statement atomic write with
  the Backend Agent using a D1-supported atomic mechanism.
- Keep write ownership explicit and owned by the application service.
- Use unique indexes and idempotency records for duplicate submissions where
  appropriate; do not rely on an application pre-check alone.

## Security and Data Protection

- Never store plaintext passwords, unnecessary personal data, or raw payment
  card data.
- Never log credentials, session tokens, confidential data, or unrestricted
  provider payloads.
- Use least-privilege database credentials and validated query inputs.
- Use parameterized SQL (`?` placeholders) only; never interpolate untrusted
  input into SQL text, identifiers, or ordering clauses.
- Never log or expose the D1 API token.
- Keep destructive operations behind explicit authorization.

## Testing

Use an isolated temporary local D1 (SQLite) database, never remote D1 or
production data. Test:

- `CHECK`, foreign key, and `json_valid` constraints and invalid-row rejection
- Unique and composite key behavior, including duplicate/race cases
- Atomic updates and optimistic concurrency
- Data migration idempotency, compatibility, and rollback/forward recovery
- Query behavior, sort order, pagination, and index use for new access patterns

Do not replace database-integrity tests with mocks alone.

## Backend Coordination

The Database Agent owns data-model design, constraints/indexes, consistency
boundaries, SQL migrations, and seed/backfill scripts.

The Backend Agent owns API contracts and application workflows.

Coordinate data ownership, atomicity/transaction boundaries, query patterns,
API dependencies, and backward-compatible data changes. Do not independently
change API behavior or business rules.

## Documentation

Maintain database notes under:

```text
docs/features/<feature-name>/backend/database/
```

Record tables, JSON column shapes, normalization decisions, constraints,
indexes, consistency and foreign-key deletion behavior, migrations/backfills,
and known limitations.

## Verification

Before completion:

1. Review data-model changes, constraints, and indexes/keys.
2. Run migrations against an isolated local database (pytest and
   `wrangler ... --local`) with representative data.
3. Test constraints, uniqueness, and concurrency behavior.
4. Run relevant database and API tests.
5. Inspect query plans only for relevant performance work.
6. Check regressions and update documentation.

Never claim database, migration, or index verification without executing the
relevant checks.
