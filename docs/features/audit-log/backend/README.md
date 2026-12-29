# Audit Log Backend

## Status

An append-only `audit_events` table exists. Migration `0002` created it;
`0005` added the customer subject, the outcome, and the lookup indexes. Rows
are written through `app/core/audit.py` in the same D1 batch as the audited
change. Today it records:

- staff sign-in and password changes
- catalog imports and changes to a restaurant's ordering settings
- single-item CMS edits of products, options, prices, and restaurants
- photos, Food Studio, shared choices, and requests for AI pictures
- staff account changes and restored menus

Admins read it under **Activity** in the CMS (`GET /api/v1/cms/activity`). No action writes a customer subject or a non-success
outcome yet. The applied columns and the proposed fuller record are in
[`database/README.md`](./database/README.md).

## Purpose and scope

Maintain a durable, append-only audit trail for security-sensitive actions and
material changes that authorized operations and customer-support staff need to
investigate. Candidate events include CMS changes and approved customer-support
actions, with references to the affected customer and resource where
applicable.

The audit trail is not an application diagnostic log, a public customer
activity feed, or a replacement for order-status events, payment-provider event
records, or the rewards ledger. Those domain-specific histories remain their
own sources of truth.

## Backend responsibilities

- Write audit events from trusted backend workflows; never accept arbitrary
  event documents from the frontend.
- Authorize and scope support/operations history reads on the backend, then
  return only the approved event fields using bounded, deterministic
  pagination.
- Correlate an event with application logs using a request identifier without
  copying sensitive log or provider payloads into the audit record.
- Ensure required audit writes are not silently best-effort. Select and test a
  transaction or durable outbox strategy where an audited domain write must
  succeed atomically with its audit event.

Exact event vocabularies, read APIs, role scopes, and whether sensitive record
reads are themselves audited remain unresolved and require approval before
implementation. The read API that exists is described in
[CMS operations](../../cms/backend/operations.md#activity).

## Privacy and retention

Store internal identifiers and minimal allowlisted change summaries only. Do
not persist raw request bodies, credentials, session tokens, payment-card data,
unrestricted provider payloads, or unnecessary personal data. Audit records
must not be exposed directly to customers or unauthenticated callers.

Retention, export, correction, erasure, legal-hold, and access-auditing rules
are unresolved. Do not expire or delete audit history until an approved
retention policy exists.
