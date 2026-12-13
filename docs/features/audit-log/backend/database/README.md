# Audit Log Persistence Design

## Proposed record boundary

Store audit events as separate `audit_events` records rather than embedding
unbounded event arrays in users, orders, or catalog records. Cloudflare D1 is
the provider; the platform database draft describes the candidate table. This
audit table and its migration are not implemented.

Each event is append-only and contains:

```text
{
  eventId,
  occurredAt,                         // UTC instant, stored as UTC timestamp text
  actor: { type, id? },               // internal ID only
  subjectCustomerId?,                 // customer context, when applicable
  action,                             // controlled action code
  resource?: { type, id },            // affected resource, when applicable
  outcome,                            // controlled outcome code
  requestId?,                         // request/log correlation
  changeSummary?: [
    { field, operation, previousValue?, currentValue? }
  ]
}
```

The action/outcome vocabularies and actor types must be defined in the backend
contract before implementation. Use D1 constraints (`NOT NULL`, `CHECK`,
`json_valid`) for stable columns;
validate reference ownership, authorization, and allowed action/resource
combinations in backend services. Previous/current values are permitted only
for explicitly allowlisted, non-sensitive fields; omit or redact other values
and never store a generic row diff.

## Access patterns and indexes

Proposed support and operations lookups need chronological, bounded history:

- Customer investigation: `(subjectCustomerId, occurredAt, eventId)`.
- Resource history: `(resource.type, resource.id, occurredAt, eventId)`.
- Authorized actor review: `(actor.id, occurredAt, eventId)`.

Fields used in these paths must be real columns, not values inside a JSON
column, so they can be indexed.

Treat these as candidate access paths. Confirm actual filters, sort order, and
pagination against approved APIs before implementing provider-specific indexes
or keys. Every query must be authorized and scoped by the backend; do not
expose arbitrary provider query expressions.

## Consistency and lifecycle

Domain-specific order/payment/rewards histories remain authoritative; audit
events reference those resources without duplicating sensitive domain payloads.
D1 rejects explicit `BEGIN`/`COMMIT` and remote HTTP batches are not atomic;
decide and test a D1-supported atomic write or a durable outbox for writes
whose invariant requires a domain change and audit record to be committed
together.
Never silently drop a required audit event.

No automatic expiry or deletion is proposed. Approve retention, redaction,
account-erasure, export, and legal-hold requirements before implementation.
The table will be created by a new numbered SQL migration in
`backend/migrations/` once the contract is approved, tested against an
isolated local D1 database first; no migration exists yet.

## Related design

See the cross-domain table boundary and open decisions in
[`database-schema-draft.md`](../../../../architecture/database-schema-draft.md#7-cross-domain-audit-and-cms-authorization).
