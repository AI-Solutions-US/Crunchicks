# Database Implementation Plan

## Status and decision boundary

This is the implementation path for platform persistence. Cloudflare D1
(SQLite-based) is the approved provider; it replaced MongoDB on 2026-12-13
before any production data existed. The decision, local/remote access modes,
migration tooling, Phase 1 schema, seed, and verification record are canonical
in the [D1 persistence README](../features/foundation/backend/database/README.md);
this plan does not repeat them. Production hosting topology and operational
ownership remain to be confirmed.

The backend has the `D1Database` adapter, health/readiness checks, versioned
SQL migrations, and repositories for the restaurant and catalog tables
(`0001`), CMS staff and audit (`0002`), customer accounts (`0003`), and pickup
orders (`0004`). Payment, delivery, offers, and rewards persistence is not yet
implemented. Do not invent feature persistence rules while extending this
foundation.

The [database schema draft](./database-schema-draft.md) holds the applied ER
diagram, the candidate tables for later steps, and the known gaps in the
applied schema. It is not the provider-neutral application contract. Keep
unresolved business rules in their feature contracts.

## Goal

Keep application services independent of vendor query syntax and persistence
models while preserving the database guarantees each workflow actually needs.
The design should make it practical to add or replace an adapter, but it does
not promise a zero-cost provider switch: query plans, indexes, table shapes,
transactions, operational setup, and data migrations remain provider-specific.

## Proposed architecture

```text
FastAPI routers
  -> feature application services
      -> feature-owned repository ports
          <- selected database adapter
              -> selected provider client
```

- **Routers** validate HTTP input and map service results to API responses.
- **Services** own authorization, domain rules, transaction boundaries, and
  workflows. They do not construct provider filters or issue database queries.
- **Repository ports** state the feature operations and guarantees needed by
  those services. Define them by aggregate or domain boundary, not as one
  universal CRUD interface.
- **Adapters** implement those ports using the selected provider, including
  its SQL, indexes, constraints, and persistence-to-domain mapping.
- **Composition/configuration** creates the shared `D1Database` adapter at
  application startup. Provider configuration and client lifecycle stay out of
  feature services.

In Python, prefer small `typing.Protocol` ports unless shared runtime behavior
or enforcement gives an abstract base class a concrete benefit. Structural
ports avoid requiring test fakes or alternate adapters to inherit an
implementation-only class.

Keep domain types and API schemas independent of provider row/model classes.
Map explicitly at the adapter boundary. Do not expose a generic
`query(sql: str)` or provider-native expression through a port.

## Contract design rules

1. Derive each port from approved feature operations and observed query
   patterns. Specify input/output types, ordering, pagination, missing-record
   behavior, uniqueness, concurrency, and failure semantics.
2. Put required guarantees in the operation contract. Examples include
   idempotent order creation, conditional state transitions, and deterministic
   customer history pagination.
3. Do not make a core guarantee optional merely because one candidate provider
   cannot supply it. Reject that provider for the workflow, redesign the
   approved workflow, or introduce a documented durable coordination pattern.
   Never silently approximate atomicity or consistency.
4. Keep optional provider-specific methods private to an adapter and its
   operational tooling. If business logic needs one, promote the required
   behavior to a port and evaluate every candidate against it.
5. Add a unit-of-work/transaction boundary only where a documented invariant
   spans multiple writes. Prefer a single atomic record operation where
   sufficient. If the selected store cannot atomically write domain state and
   a required audit/outbox event, resolve a supported transaction or durable
   outbox design before implementation.
6. Design bounded, deterministic pagination and indexes/keys together from the
   actual feature query patterns. Do not rely on unbounded scans for customer,
   order, support, or operations workflows.
7. Keep payment-provider side effects outside database transactions. Use
   idempotency and verified provider events according to the checkout contract;
   a database adapter must not imply a distributed transaction with a provider.

Illustrative port shape only; names and semantics must be confirmed by feature
contracts:

```python
class OrderRepository(Protocol):
    async def get(self, order_id: OrderId) -> Order | None: ...

    async def create_if_absent(
        self, order: Order, idempotency_key: str
    ) -> Order: ...

    async def list_for_customer(
        self,
        customer_id: CustomerId,
        *,
        cursor: OrderCursor | None,
        limit: int,
    ) -> Page[Order]: ...
```

`create_if_absent` must define duplicate-key behavior and concurrency semantics,
not just its method name. Do not copy this sketch into the code until the order
API and persistence contract are approved.

## Future provider evaluation

Evaluate candidates against the same documented workload and invariants,
using isolated prototypes where a claim is uncertain:

| Candidate | Initial fit to investigate | Constraints to verify |
|---|---|---|
| Cloudflare D1 | Approved provider (SQLite-based, relational). Migrations `0001`–`0005` are applied. The deployed API uses the Worker binding, where batches are atomic. | Multi-statement atomicity for payment and ledger writes (batches are atomic over the binding, not over the remote HTTP API), database size and throughput limits, backup and Time Travel restore, and operational cost. |
| DynamoDB | Managed key-value/document storage with explicit key and index design. | Each required query must map to partition/sort keys or indexes; assess denormalization, conditional writes, transaction limits, hot-key risk, and migration/operations needs. |
| Cloudflare Workers KV | Edge-distributed, read-heavy, cacheable values such as published configuration or cached projections. | Cloudflare documents KV as eventually consistent and not suitable where atomic operations or transactional reads/writes are required. Do not select it as the sole authoritative store for workflows needing those guarantees without an approved redesign. |

The DynamoDB and Workers KV rows are notes for future adapter evaluation, not
additional approved providers. Workers KV's
consistency and use-case guidance is documented in
[Cloudflare's KV overview](https://developers.cloudflare.com/kv/concepts/how-kv-works/).
DynamoDB query requirements are described in the
[DynamoDB Query API](https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_Query.html).

Use the platform's real query patterns as the benchmark: published catalog
reads by restaurant/release/category, cart ownership and updates, customer
order history, restaurant order queues, idempotent order creation, order
status history, reward ledger history, and support audit lookup by customer or
resource. Also evaluate data residency, expected scale, recovery objectives,
security controls, staffing/operational burden, and total cost. Any future provider choice is a project-owner decision after this comparison.

## Implementation phases and gates

### Phase 1 — Resolve the provider-neutral contract

- Reconcile application contracts so provider query syntax and persistence
  models do not leak into services.
- Review the ER/domain draft with the feature contracts. Mark provider-specific
  structures, indexes, constraints, and migration assumptions as candidate
  mappings.
- Document reads, writes, consistency, uniqueness, idempotency, deletion,
  retention, and pagination requirements per feature.
- Resolve core business decisions that change persistence boundaries, including
  cart/order ownership, order lifecycle, rewards accounting, CMS roles, and
  audit retention.

**Exit:** each required workflow has a reviewed persistence contract and known
access patterns. Unresolved requirements remain explicit; they are not filled
with adapter defaults.

### Phase 2 — Select and approve the provider

- Score candidates against the same access patterns, correctness guarantees,
  security, operating model, recovery, cost, and deployment constraints.
- Prototype only the uncertain operations that could disqualify a candidate;
  do not build a complete second or third adapter speculatively.
- Confirm provider, deployment topology, SDK/driver, local/test setup,
  configuration/secrets approach, backup/restore, and migration approach.

**Status:** Cloudflare D1 is approved (2026-12-13), replacing the earlier
MongoDB approval. This gate applies again before implementing any additional
provider.

### Phase 3 — Define ports and adapter contract tests

- Define feature-owned repository `Protocol`s (or a justified equivalent)
  around the reviewed operations.
- Define typed domain values, cursors/pages, and expected concurrency/error
  outcomes without leaking provider types.
- Create a shared repository contract test suite. Include duplicate submissions,
  conditional transitions, deterministic sorting/pagination, and failure
  behavior where relevant.
- Keep conformance tests independent of implementation details; run them
  against the selected adapter and an isolated instance/emulator of the real
  provider.

**Exit:** contracts express required semantics and the selected provider can
pass the behavior tests without a success-shaped fallback.

### Phase 4 — Bootstrap the D1 persistence adapter

- Add settings and lifecycle management for the approved provider.
- Implement explicit persistence models/mappers and repositories for the first
  vertical feature slice; add only keys, constraints, and secondary indexes
  justified by its access patterns.
- Add reviewed, versioned schema migrations (numbered SQL files) and separate
  idempotent seed/backfill tooling.
- Verify local startup, readiness if required by deployment, isolated test
  setup, backup/restore procedure, and safe secret handling.

The D1 adapter currently provides lifecycle, health/readiness checks, the
Phase 1 migration, and catalog/restaurant read repositories. Backup/restore
and remote verification are not yet recorded (see the
[D1 persistence README](../features/foundation/backend/database/README.md)).
No other feature repository is ready to persist until its approved contract
defines the needed operations and consistency guarantees. After feature
contracts are approved, implement identity and authorization, CMS/audit,
offers/rewards, cart,
checkout/orders/payments, and tracking in dependency order. Do not persist a
feature before its domain/API contract and data integrity rules are agreed.

### Phase 5 — Verify and operate

- Run unit, API, repository contract, provider integration, and migration tests
  against isolated data.
- Verify access control, uniqueness under concurrent requests, atomic update
  semantics, idempotency, pagination, retention behavior, and recovery paths.
- Inspect provider query plans/metrics only for demonstrated performance
  concerns; validate indexes/keys against representative data.
- Record operational monitoring, backup/restore, incident response, and
  provider-specific failure modes before production use.

## Switching providers later

Repository ports reduce the application changes only when the replacement
implements the same behavior and guarantees. A switch still requires a new
adapter, provider-specific data model/indexes, data export and transformation,
backfill/reconciliation, cutover and rollback planning, and full contract and
integration verification. Plan a dual-write period only if the migration
strategy requires and can safely reconcile it; do not assume it is necessary or
safe by default.

## Open decisions

- Which production access topology for D1 is approved (remote HTTP query API,
  a Worker binding, or a backend hosted near D1), and how are published menus
  cached?
- Which D1-supported mechanism provides multi-statement atomicity for cart,
  order, and ledger writes?
- What consistency, atomicity, idempotency, and recovery guarantees are required
  for each workflow?
- Which identifier, money, timestamp, and pagination representations belong in
  provider-neutral contracts?
- What are the retention, erasure, backup, restore, monitoring, and operational
  ownership requirements?

## Related documentation

- [Database domain model and candidate mapping](./database-schema-draft.md)
- [System integration architecture](./system-integration.md)
- [Full-stack implementation roadmap](../implementation-plan.md)
- [Backend engineering guidance](../../backend/AGENTS.md)
