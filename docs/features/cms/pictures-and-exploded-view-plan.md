# Plan: product pictures, option pictures, and the exploded view

Status: **Built except step 5** (background removal), 2026-12-24. "Today" below
means before that work. The plan covers three
questions: how admins add pictures to products and options, where customers
should see the exploded view, and how admins set one up.

## Summary

1. **Product photos:** add the photo field to the *Add product* form. Today it
   appears only after the product has been saved.
2. **Option pictures:** use one shared picture library, and pick from it inside
   the options editor. The Food Studio already is that library, but the options
   editor does not connect to it.
3. **Exploded view:** keep it in the product window and on one homepage slide.
   Show the finished dish everywhere else.
4. **Setting up an exploded view:** the admin lists the layers in order and the
   site arranges them, with a live preview. No dragging parts into position.

Parts 1 to 3 need no database change. Part 4 does.

## What exists today

| Need | Today | Gap |
|---|---|---|
| Photo of a product | `PhotoEditor` on the product's edit page | Missing from `/cms/products/new`. The product list and the top of the edit page show the drawing even when there is a photo. |
| Picture of an option | Food Studio (`/cms/ingredients`): each option **name** is linked to an ingredient, and the ingredient has the photo | `ProductOptionsEditor` shows no pictures and does not mention the Food Studio. |
| Reuse | One link covers every product with that option name | Renaming an option loses its picture until someone links it again. |
| Exploded view | Drawings with hand-written positions in `food-art/dishes.ts`, chosen by product name | Admins can list ingredients and their order, but the order is not used. A new kind of dish needs a developer. |

Uploads also need photo storage (Cloudflare R2) to be switched on. The CMS says
so when it is off. See [photos](./backend/photos.md).

## How other systems do it

| System | What it does | What we take from it |
|---|---|---|
| [Square, items][sq-items] | Images are set in the same form that creates the item | Photo field in *Add product* |
| [Square, modifiers][sq-mod] | A modifier set is made once and applied to many items. Changing it for one item disconnects that item from later changes. | Share by default |
| [Uber Eats menu API][uber] | Every option is itself an item with its own optional image, and several groups can use the same item | The picture belongs to the option's food, not to one product |
| [Eats365][eats] | *Shared* modifiers update everywhere. *Templates* are copies that do not. | Say clearly when a change affects other products |
| [Lunchbox][lunch] | Modifier images go into a media library. Square, 500 × 500, about 150 KB. | One library, small square pictures |
| [Appfront][app] | Modifier images are a setting that can be off | Not every option needs a picture |

Square's modifier help page does not mention pictures, so option pictures are
not universal. We found no restaurant admin panel with an exploded view editor;
part 4 is our own design.

## Part 1: product photos

In *Add product*, a photo field sits beside the name and description:

```text
┌ Add product ───────────────────────────────────┐
│ ┌───────────┐  Name      [ Spicy Sandwich    ] │
│ │  + Photo  │  Category  [ Sandwiches        ] │
│ │  or drop  │  Description [                 ] │
│ └───────────┘                                  │
│ Optional. Customers see a drawing without one. │
└────────────────────────────────────────────────┘
```

- The browser prepares and previews the photo at once, but uploads it only
  after the product is saved, because a photo needs a product ID.
- If the upload fails, the product stays. The edit page opens and says the photo
  was not saved, with a button to try again.
- The product list and edit page show the real photo when there is one, and the
  list can be filtered to products without a photo.

This uses the existing endpoints: create the product, then
`PUT /cms/photos/product/{id}`.

## Part 2: option pictures

### Approaches

| Approach | Good | Bad |
|---|---|---|
| A. Upload a picture on each option of each product | Simple to understand | Ranch is uploaded again for every product, and the copies drift apart |
| **B. Shared library, picked in the options editor (recommended)** | Upload Ranch once. Works with the existing tables and links. | One change affects many products, so the screen must say so |
| C. Shared option groups, like Square's modifier sets | Also shares names, prices, and rules | Options are stored inside each product today, so this needs a new data model, an import change, and a data move |

Choose B. C is worth its own plan if editing the same sauce list in many
products becomes the bigger problem. B does not block it.

### How it works

```text
Choices
[ranch]  Ranch            No extra   Preselected ☐
[ + ]    Mango Habanero   +0.50      Preselected ☐
   │
   └─ Choose a picture ────────────────────────
      Search [ mango          ]
      [Ranch] [BBQ] [Buffalo] [Garlic] …
      [ Upload a new picture ]   [ No picture ]
```

- Each choice has a small picture. Clicking it opens the library.
- When a typed name already has a picture, it appears by itself.
- **Upload a new picture** adds an ingredient with the option's name, so the
  admin never has to leave the product.
- Replacing a picture that is in use says where: "Used in 14 products. This
  changes all of them." It stays a draft until approved, as now.
- **Renaming** an option carries its picture to the new name. The old name keeps
  its link, because other products may still use it.
- **No match, no picture.** An option without a picture shows only its name.
  Today it can fall back to a drawing of the whole product, which is misleading
  for choices such as "No ice".

Limit of this approach: the same name always shows the same picture. If "Spicy"
means a sauce in one product and a chicken in another, use clearer names.

## Part 3: where the exploded view belongs

The exploded view answers one question: *what is in this?* That matters when
somebody is choosing or changing a dish. When they are browsing, they need to
recognise the food quickly.

| Place | Now | Proposed |
|---|---|---|
| Product window | Comes apart by itself after 0.45 seconds, and again on any choice | **Keep, on request.** Opens as the finished dish with a "See what's inside" button. Once open, it stays open and follows the choices. |
| Homepage carousel | Every slide | **One slide only**, for a layered dish such as the sandwich |
| Homepage "On the menu" | On hover | Finished dish |
| Menu categories | On hover | Finished dish |
| Menu product cards | On hover | Finished dish |
| Bag, offers, rewards | Finished dish | No change |
| CMS | Finished dish | Only in the exploded view editor's preview |

Reasons:

- **Hover does not exist on phones**, so many customers never see it on cards.
- **Repeated motion gets tiring.** Nielsen Norman Group advises asking how often
  someone meets an animation in one visit, because repeated ones slow people
  down ([animation purpose][nn-use]).
- **It will become uneven.** A product with a real photo does not come apart on
  a card. As photos are added, some cards would move and others would not.
- **It suits only layered food.** A sandwich, wrap, or bowl has an inside.
  Tenders, fries, and drinks only spread out.

Baymard does recommend extra pictures in product lists, but as clearly
signalled additional photos ([Baymard][bay]). If we want movement on cards
later, a second real photo is a better use of it. Cards keep a plain hover
effect so they still look clickable.

### Never mix photos and drawings

- A product with a drawing may come apart into drawings.
- A product with a real photo shows "See what's inside" only when **every**
  layer has an approved photo.

Today a photographed product can switch to a drawing, and one dish can contain
both.

## Part 4: how an admin sets up an exploded view

This extends the existing *ingredients* section on the product page (issue #67).

```text
┌ What's inside ─────────────────────────────────┐
│ Style  (•) Stack  ( ) Bowl  ( ) Does not open  │
│                                                │
│ Top                              Preview       │
│ ⠿ [img] Bun top                  ┌──────────┐  │
│ ⠿ [img] Lettuce                  │ finished │  │
│ ⠿ [img] Pickles                  │    or    │  │
│ ⠿ [img] Crispy chicken           │  apart   │  │
│ ⠿ [ ? ] Customer's sauce         └──────────┘  │
│ ⠿ [img] Bun bottom               [Take apart]  │
│ Bottom                                         │
│ [+ Add layer]   ⚠ Lettuce needs a photo        │
└────────────────────────────────────────────────┘
```

1. **Choose a style.** *Stack* for sandwiches and wraps, *Bowl* for platters,
   *Does not open* for everything else. The default is *Does not open*.
2. **Add layers** from the same library as the options. A picture uploaded for
   an option can be a layer too.
3. **Put them in order**, by dragging or with up and down buttons.
4. **Mark the customer's choice.** "Customer's sauce" shows where the chosen
   sauce goes. It points to one of the product's option groups.
5. **Check the preview**, which uses the same component customers see.
6. **Save.** Missing photos are listed, and the button stays hidden from
   customers while the "never mix" rule is not met.

The site works out the positions from the order and each picture's shape. Each
layer also has a size: small, normal, or large. Free positioning is left out on
purpose: it is slow to do and must work in both tall and wide frames.

### What the pictures must look like

Layers fit together only if they are photographed alike:

- One ingredient per picture, on a transparent background, cropped close.
- The same slightly raised side view, distance, and light for every layer. A
  picture taken from straight above will not stack.
- PNG or WebP, at least 800 pixels on the longest side. JPEG cannot be
  transparent.
- Photograph the ingredients of one dish in one session.

### Removing the background

| Option | Notes |
|---|---|
| **Staff upload a finished cut-out (start here)** | Works now. The CMS already warns when a picture has a background. |
| **Cloudflare's background removal (test next)** | Billed as a normal image transformation, with no separate AI charge ([docs][cf]). Has limits on where it runs, so test it with our storage first. Fits issue #65. |
| IMG.LY in the browser | AGPL licence or a paid one, and a model download of about 40 MB or more ([npm][imgly]). Not recommended. |

Whichever is used, a person approves the result before customers see it.

### Data

One migration on `product_recipes`:

- `style`: `stack`, `bowl`, or `none`
- each part in `parts_json` gets an optional `size`, and may name an option
  group instead of an ingredient

Products that are not set up keep today's drawings, so nothing disappears on the
day it ships. The positions in `dishes.ts` can be retired dish by dish.

## Build order

| Step | Contents | Database change |
|---|---|---|
| 1 | Photo in *Add product*, real photos in the CMS lists | No |
| 2 | Picture picker in the options editor, rename keeps the picture, no misleading fallback | No |
| 3 | Exploded view only where part 3 says, and the "never mix" rule | No |
| 4 | Exploded view editor and automatic layout | Yes |
| 5 | Background removal trial | To be decided |

Steps 1 to 3 are independent of each other. Do them first: they fix what admins
and customers notice now.

### Done when

- An admin can add a product with a photo and pictured options without opening
  the Food Studio.
- One Ranch picture, uploaded once, shows in every product that offers Ranch.
- A failed photo upload never loses the product.
- No card on the homepage or menu comes apart.
- An admin can set up a sandwich's exploded view without a developer, and it
  looks right on a phone and a desktop.
- Everything works with a keyboard and with reduced motion switched on.

## Decisions needed

| # | Question | Recommendation |
|---|---|---|
| 1 | Should the product window come apart by itself? | No, only with the button. The cost: customers do not see their choices inside the dish until they open it. |
| 2 | May a brand-new option picture go live without a separate approval? | Yes, after a preview, because nothing else uses it yet. Replacements still need approval. |
| 3 | Who takes the ingredient photos and cuts them out? | Agree before step 4. Without them the editor shows only drawings. |
| 4 | Do we also want shared option groups (approach C)? | Not now. Plan it separately. |

## Sources

Read in full on 2026-12-24: Square, Eats365, Lunchbox, Appfront, Uber, and
Baymard. Nielsen Norman Group, Cloudflare, and IMG.LY were read as search
extracts only, so check those pages before relying on details.

[sq-items]: https://squareup.com/help/us/en/article/8335-create-and-edit-items
[sq-mod]: https://squareup.com/help/us/en/article/5119-create-and-manage-item-modifiers
[uber]: https://developer.uber.com/docs/eats/guides/menu-integration
[eats]: https://support.eats365pos.com/menu-setup/set-up-and-manage-modifier-presets
[lunch]: https://support.lunchbox.io/en/articles/8684551-nested-modifiers-setup
[app]: http://help.appfront.ai/en/articles/10345212-mobile-ordering-pro
[bay]: https://baymard.com/blog/secondary-hover-information
[nn-use]: https://www.nngroup.com/articles/animation-usability/
[cf]: https://developers.cloudflare.com/images/optimization/features/
[imgly]: https://www.npmjs.com/package/@imgly/background-removal
