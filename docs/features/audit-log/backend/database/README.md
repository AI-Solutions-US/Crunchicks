# Audit Log Persistence Design

## Applied table (`0002_staff_auth.sql`, `0005_schema_fixes.sql`)

A minimal `audit_events` table exists on Cloudflare D1. It is append-only and
written through `app/core/audit.py` in the same D1 batch as the change it
records:

| Column | Notes |
|---|---|
| `id` | Random hex ID. |
| `occurred_at` | UTC ISO text. |
| `actor_type` | `staff` or `system`. |
| `actor_id` | Staff user ID; no foreign key, so history outlives accounts. |
| `action` | `staff.signed_in`, `staff.password_changed`, `catalog.imported`, `restaurant.ordering_changed`; from step 7 `product.created`, `product.updated`, `product.status_changed`, `prices.changed`, `restaurant.created`, `restaurant.updated`; from step 7b `product.options_updated`. Later features add their own, for example `photo.added`, `recipe.updated`, `choice_list.updated`, `picture.requested`, `staff.created`, and `catalog.restored`. |
| `resource_type`, `resource_id` | Optional affected resource. |
| `subject_customer_id` | Added in `0005`. Optional customer the event concerns; no foreign key. Not written yet. |
| `outcome` | Added in `0005`. `succeeded`, `failed`, or `denied`; default `succeeded`. |
| `request_id` | Request correlation ID. |
| `summary_json` | JSON object of allowlisted, non-sensitive values. CMS edits store only changed fields as `{field: {from, to}}`. |

Indexes: `(occurred_at, id)`, and from `0005` `(subject_customer_id,
occurred_at, id)`, `(resource_type, resource_id, occurred_at, id)`, and
`(actor_id, occurred_at, id)`. Admins read events with
`GET /api/v1/cms/activity`; see [CMS operations](../../../cms/backend/operations.md#activity).

Not yet built from the proposed record below: customer actors.
`audit_statement(..., condition=...)` can make the audit row depend on the
change it records. The CMS edits use this so that a stale write leaves no audit
row; see [catalog editing](../../../cms/backend/catalog-editing.md).

## Proposed record boundary

Store audit events as separate `audit_events` records rather than embedding
unbounded event arrays in accounts, orders, or catalog records.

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

All three indexes exist since `0005`. Treat the access paths as candidates. Confirm actual filters, sort order, and
pagination against approved APIs before implementing provider-specific indexes
or keys. Every query must be authorized and scoped by the backend; do not
expose arbitrary provider query expressions.

## Consistency and lifecycle

Domain-specific order/payment/rewards histories remain authoritative; audit
events reference those resources without duplicating sensitive domain payloads.
D1 rejects explicit `BEGIN`/`COMMIT`. The audit insert is added to the same
`run_batch` as the domain change, which is atomic in the deployed Worker
(`binding` mode) and in `local` mode but not over the remote HTTP API. Never
silently drop a required audit event.

No automatic expiry or deletion is proposed. Approve retention, redaction,
account-erasure, export, and legal-hold requirements before adding any.
Changes to the table go in a new numbered SQL migration in
`backend/migrations/`, tested against an isolated local D1 database first.

## Related design

See the cross-domain table boundary and open decisions in
[`database-schema-draft.md`](../../../../architecture/database-schema-draft.md#7-cross-domain-audit-and-cms-authorization).
