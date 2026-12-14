# CMS Backend

## Status

An authenticated and authorized operations CMS is in scope. The current
`/cms` UI uses mock/read-only data and its actions do not persist. There is no
CMS backend, user authorization, or media service yet.

## Responsibilities

- Expose protected management operations for approved resources such as
  categories, products, variants, modifier groups, prices, availability,
  promotions, and media metadata.
- Validate business constraints and relationships on every write.
- Support an approved draft/review/publish lifecycle.
- Enforce role- and resource-level permissions on the backend.
- Write CMS changes to the cross-domain audit trail described in
  [`Audit Log Backend`](../../audit-log/backend/README.md).
- Publish only valid catalog/offer versions to public storefront reads.

## Operations to contract

- List/read management resources with filters and pagination.
- Create/update/archive supported resources.
- Validate a draft and preview its public representation.
- Publish/unpublish under explicit permission checks.
- Manage media metadata/upload handoff through an approved storage provider.
- Read authorized audit history according to the approved access and retention
  policies.

Exact APIs and workflows depend on the CMS domain contract and must be designed
before implementation.

## Security and integrity requirements

- UI visibility is not authorization; enforce permissions in FastAPI.
- Separate public storefront reads from protected CMS reads/writes.
- Validate catalog references, prices, schedules, and modifier rules before
  publishing.
- Use optimistic concurrency or another documented conflict strategy for
  concurrent edits.
- Keep uploaded media private until authorized/published and validate type,
  size, and ownership.
- Never expose credentials or unrestricted storage URLs to the browser.

## Unresolved decisions

- CMS roles, permissions, restaurant/store scopes, and staff account
  provisioning.
- Draft/review/publish and rollback/version-history workflow.
- Media storage provider, upload mechanism, retention, and licensing.
- Audit-event retention, search, export, and operational ownership.
- Whether price/inventory edits are store-scoped and who approves them.
