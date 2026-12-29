# CMS administration frontend

With API data, every section in the menu uses the backend: Orders, Products,
Shared choices, Photos, Food Studio, Pricing, Import, Restaurants, Rewards, Staff, Activity,
and Account. Combinations and Promotions are mock-only and say they
need the backend. Target backend authorization, validation, persistence,
publishing, and audit contracts are in
[`../backend/README.md`](../backend/README.md).

With mock data, the `/cms` route group is a demo: typed mock services feed
read-only tables for products, combinations, pricing, images, and promotions,
and their action buttons do nothing. Authentication, authorization,
validation, persistence, media storage, publishing, and audit history are
backend responsibilities.

## Look and layout

`/cms` has its own look, set by the `.cms` class (`app/cms/layout.tsx`,
`app/globals.css`): neutral grays, one burnt orange that passes AA contrast
with white text, 8px corners, and the Figtree font. The class overrides the
storefront's CSS variables, so shared `Button`, `Card`, and `Input` follow it.

- Menu at the side from 1024px, one scrolling row below that.
- The page title and its one-line description come from the path
  (`CmsPageHeader`). Add new pages there; do not repeat the title in a card.
- **Overview** (`CmsOverview`) shows open and late orders, online ordering, and
  sold-out items (admins) for the first eight restaurants. Each fact links to
  the page that changes it. A call that fails shows "Could not load".
- **Orders** are tickets (`OrderTicket`) in New, Preparing, and Ready columns,
  sorted by due time. Times count down within 90 minutes and turn red when late.
- **Products** are grouped by category with the storefront's dish pictures.
- **Pricing** names each product once and keeps Save in view while scrolling.
- `RestaurantPicker` shows its search only above six restaurants.
- Use sentence case, at most one filled button per section, and 44px touch
  targets below 1024px, because the kitchen uses a tablet.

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

## Photos

A photo can be chosen while adding a product. It is uploaded after the product is
saved (`addProduct.ts`), because a photo needs a product ID. If only the upload
fails, the product stays, and its page offers the same photo again.

`/cms/images` (Photos, admins only) shows which products still need a photo and
edits category photos. The product list can also be filtered to products without
one. A saved product's photo is edited on its own page with `PhotoEditor.tsx`.
Choosing and previewing is `PhotoField.tsx`; `preparePhoto.ts` makes the sizes in
the browser. Contract:
[`../backend/photos.md`](../backend/photos.md).

## Food Studio

`/cms/ingredients` (admins only) lists every ingredient, what each product still
needs, and which ingredient each choice shows. An ingredient's page compares a
draft photo with what customers see and approves it. `foodStudio.ts` works out
what is missing. Contract: [`../backend/food-studio.md`](../backend/food-studio.md).

Each choice in the options editor has its picture beside it, chosen from the same
library or uploaded there (`PicturePicker.tsx`). `optionPictures.ts` holds the
rules: a name that has a picture shows it by itself, a renamed choice takes its
picture along, and an existing picture is never replaced by a rename. A new
picture is live after its preview. Replacing one that is in use first says how
many products it changes.

### What's inside

`RecipeEditor.tsx` on a product's page sets how its picture comes apart: a style,
and the layers in order. Layers are moved by dragging (`LayerList.tsx`, with
`@dnd-kit/react`, by mouse, touch, or keyboard) or with buttons. The site works
out the positions. A layer can also be the customer's choice in one of the
product's questions.

`DishPreview.tsx` draws the same component, from the same mapping, as the product
window, with the first pictured answer to each question chosen. `dishPreview.ts`
builds that input and lists what keeps the dish closed. The preview can still be
taken apart then, with a warning that customers cannot. Label sizes follow the
staff member's screen, so on a wide one the phone preview shows larger labels. Its rules must match
`composeDish.ts`; a test compares the two.

Design of product photos, option pictures, and the exploded view:
[`../pictures-and-exploded-view-plan.md`](../pictures-and-exploded-view-plan.md).
How it was built:
[`../pictures-and-exploded-view-implementation.md`](../pictures-and-exploded-view-implementation.md).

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
