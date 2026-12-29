# CMS Backend

## Status

An authenticated and authorized operations CMS is in scope. Staff sign-in and
roles exist; see [`authentication.md`](./authentication.md). Admins can add,
edit, and hide single restaurants and products and change prices and
availability, and edit product options, from forms; see
[`catalog-editing.md`](./catalog-editing.md).
They can manage staff, see the activity log, and restore an earlier menu; see
[`operations.md`](./operations.md). They can also replace restaurants, menu, and prices from CSV files; see
[`catalog-import.md`](./catalog-import.md). They upload product and category photos; see
[`photos.md`](./photos.md), and keep ingredients, their photos, and recipes in the Food Studio; see
[`food-studio.md`](./food-studio.md). Lists of choices that products share are in
[`shared-choices.md`](./shared-choices.md), and pictures made with AI in
[`picture-maker.md`](./picture-maker.md). Drafts and promotions do not exist yet. With mock data, `/cms` is a demo whose actions do not persist.

## Single items and bulk import

Staff need two ways to change restaurants and the menu:

| Way | Use | Status |
|---|---|---|
| **Forms, one item at a time** | Day-to-day work: add a restaurant or a product, edit its details, change a price, mark an item unavailable, hide a product or close a restaurant | Done (step 7); see [`catalog-editing.md`](./catalog-editing.md) |
| **CSV import** | Bulk work: the first menu, a new location with the full menu, menu-wide price changes | Done; see [`catalog-import.md`](./catalog-import.md) |

Scope of the forms (step 7):

- **Restaurants:** add one, edit its name, address, coordinates, time zone,
  pickup/delivery, and open/closed status. A new restaurant can copy the menu
  and prices of an existing one.
- **Products:** add one with its category, variants, and a price per variant
  for the chosen restaurants; edit its name, description, category, display
  order, and variants; hide and show it.
- **Prices and availability:** per restaurant and variant, optionally applied
  to every restaurant.
- Hide instead of delete. Orders keep their own copies of names and prices, so
  hiding or editing never changes past orders.
- Product options (for example sauce choices) have their own editor, added in
  step 7b; see [Product options](#product-options-step-7b).
- Every change is recorded in `audit_events`.

Decided on 2026-12-17:

- **Roles:** only `admin` may use the forms. The `editor` role stays read-only
  for now; see the roles table in [`authentication.md`](./authentication.md).
- **Releases:** an edit changes the live published release in place. A stale
  edit returns `409 edit_conflict`, so neither an import nor another admin's
  save is overwritten silently.

## Product options (step 7b)

Status: **Done** (2026-12-20). Admins edit a product's option groups and
choices on its CMS page; the API contract is in
[`catalog-editing.md`](./catalog-editing.md#product-options) and the design in
[`product-options-plan.md`](./product-options-plan.md). Research on what the
options should be:
[`crunchicks-options-research.md`](../../menu/backend/database/crunchicks-options-research.md).

Scope:

- On a product's page, add, edit, reorder, and remove **option groups**: the
  title (the question, for example "Choose a Sauce" or "Spice level"), how many
  choices are allowed (`min`/`max`), and which variants the group applies to
  (all by default).
- In each group, add, edit, reorder, and remove **choices**: name, extra price
  (none or positive decimal text), and whether it is preselected.
- **Copy groups from another product**, for lists used on several products.
- The same rules as the CSV options file (shared code in
  `catalog_import/rules.py`), plus limits of 20 groups per variant and 50
  choices per group.
- The same rules as step 7: admins only, edits change the live menu, one audit
  row per save (`product.options_updated`), and a stale save returns
  `409 edit_conflict`.
- No schema change: groups are stored in the variant data
  (`catalog_products.variants_json`, `modifierGroups`), as the import writes
  them. The CSV options file still works and still replaces everything.

Decided on 2026-12-20:

- **Shared option groups:** copied per product, with the "Copy groups from"
  control. Since 2026-12-26 products can also share a list of choices; see
  [`shared-choices.md`](./shared-choices.md).
- **Removing a choice that is in someone's bag:** the bag re-checks every line
  with `POST /orders/quote`; the line shows "Change or remove this item to
  continue.", and the order API rejects it. Renamed choices keep their IDs, so
  they stay valid.
- **Extra prices** are the same at every restaurant.

Still open:

- **Approval of the option lists.** The menu files have options for 19 products,
  based on the menu boards and on
  [assumptions](../../../../backend/catalog/README.md#assumptions). Spice levels on the current Crunchicks site are user-reported.
  The site could not be researched because a Cloudflare check blocked it.
  Popeyes informs the interaction only, never the options. The client must
  confirm the lists; the questions are in the research document, section 6.
- Not supported: the same choice picked twice, "first N free", choices inside
  choices, and per-restaurant choices (plan, section 3).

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

- Confirmation of the proposed `admin`/`editor` roles, and whether staff are
  limited to certain restaurants.
- Whether a draft/review/publish workflow is needed. Edits are live at once, and
  earlier menus can be restored.
- Rights to the photos that staff upload. Storage and upload are decided; see
  [`photos.md`](./photos.md#storage).
- Audit-event retention, search, export, and operational ownership.
- Who approves price changes. They are per restaurant and need an admin.
