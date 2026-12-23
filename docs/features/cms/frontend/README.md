# CMS administration frontend

With API data, Orders, Restaurants, Products, Pricing, Import, and Account use
the backend. Combinations, Images, and Promotions are mock-only and say they
need the backend. Target backend authorization, validation, persistence,
publishing, and audit contracts are in
[`../backend/README.md`](../backend/README.md).

With mock data, the `/cms` route group is a demo: typed mock services feed
read-only tables for products, combinations, pricing, images, and promotions,
and their action buttons do nothing. Authentication, authorization,
validation, persistence, media storage, publishing, and audit history are
backend responsibilities.

## Single items (step 7)

Admins add, edit, and hide one restaurant or product at a time and change
prices and availability. Contract:
[`../backend/catalog-editing.md`](../backend/catalog-editing.md).

| Page | What it does |
|---|---|
| `/cms/products` | Searchable product list, including hidden products |
| `/cms/products/new` | Add a product: name, category (pick one or type a new one), description, variants with prices, and the restaurants that sell it |
| `/cms/products/[productId]` | Edit details and variant names, add a variant, hide or show the product. Below it, the **Options** editor (step 7b, `ProductOptionsEditor.tsx`): add, edit, reorder, and remove option groups and choices, choose the variants each group applies to, set extra prices and preselected choices, and copy groups from another product. One save replaces all groups; it previews the helper text customers see ([contract](../backend/catalog-editing.md#product-options), [plan](../backend/product-options-plan.md)). |
| `/cms/pricing` | Pick a restaurant, then edit each variant's price and availability. Saves only changed rows, optionally to every restaurant. |
| `/cms/restaurants` | *Restaurant details* form above the ordering settings |
| `/cms/restaurants/new` | Add a restaurant, optionally starting with another restaurant's menu and prices |

- Server pages load data with `staffRequest`; client forms
  (`ProductForm`, `PriceEditor`, `RestaurantDetailsForm`) save with
  `services/catalogAdminService.ts`. Wire types are in
  `types/catalogAdmin.types.ts`.
- Error messages come from `components/cmsErrorText.ts`. A `409 edit_conflict`
  asks the admin to reload; a `422` names the field.
- Editors see the read-only product view and a note on Pricing; the forms are
  admin-only, and the API enforces it.
- Before there is a published menu, Products and Pricing say to import one
  first.
- Forms for the selected restaurant sit in one wrapper keyed by restaurant ID.
  Without it, switching restaurants by client navigation left the previous
  restaurant's details form on the page.

## Operations

Staff (`StaffManager`), Activity (`ActivityLog`), and the earlier menus on the
Import page (`MenuVersions`) are admin-only. Contract:
[`../backend/operations.md`](../backend/operations.md).

- `/cms` has its own shell without the customer header, footer, or bag
  (`AppShell`). Navigation shows only what the role may use.
- The order board chimes every 5 seconds while an order is waiting, after staff
  turn the sound on (`useNewOrderAlert`). Browsers allow sound only after a
  click, so it is turned on per visit.
- Pricing can be searched. Changed rows stay visible while searching, so nothing
  unseen is saved.

## CSV import

`/cms/import` checks files before importing and sends exactly the content that
was checked. See [`../backend/catalog-import.md`](../backend/catalog-import.md).

## Sign-in

With API data, every page in `app/cms/(console)` requires a staff session and
redirects to `/cms/login` without one. Pages must load data with `staffRequest`
(`services/staffSession.server.ts`), which forwards the session to the API.
Sections without a backend say they are not available instead of showing demo
content. With mock data there is no sign-in. See
[`../backend/authentication.md`](../backend/authentication.md).
