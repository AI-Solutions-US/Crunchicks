# Homepage Content Backend

## Status

Not implemented. With API data the homepage shows fixed content from
`frontend/src/features/home/data/staticHome.ts`; with mock data it shows demo
slides, crowd favorites, and promotional cards.

## Responsibilities

- Return published homepage campaign content, navigation actions, featured
  products, and active promotions.
- Return only active content with schedule and audience rules applied by the
  backend/CMS.
- Keep homepage content linked to canonical product/offer IDs rather than
  duplicating product prices or offer eligibility.
- Allow the authorized CMS workflow to author and publish supported content.

## Operations to contract

- Read the current published homepage configuration.
- Resolve referenced product/offer records using the owning menu/offers
  contracts.
- Provide CMS-authorized draft, validation, publish, and unpublish operations
  where the agreed content workflow requires them.

## Rules and unresolved decisions

- Confirm whether homepage ordering, campaigns, and featured items are managed
  in the CMS or a separate content service.
- Define schedule/time-zone behavior, localization, audience targeting, cache
  invalidation, and preview behavior before implementing.
- Do not copy reference-site creative or brand assets without permission.

The current frontend implementation is described in
[`../frontend/README.md`](../frontend/README.md); shared CMS boundaries are in
[`../../cms/backend/README.md`](../../cms/backend/README.md).
