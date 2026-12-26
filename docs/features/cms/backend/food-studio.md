# CMS: Food Studio ingredients and recipes

Status: **Done** (issue #64), the first part of the Food Studio (#68). Staff can
arrange the exploded view (#67) and [make pictures with AI](./picture-maker.md)
(#65, #66).
Code: `backend/app/features/ingredients/`. Tests: `backend/tests/test_ingredients_api.py`.

## What is stored

| Table | Holds | Tied to |
|---|---|---|
| `food_ingredients` | Name, kind, and the drawing shown until a photo is approved | Its own ID |
| `food_ingredient_photos` | At most one `approved` and one `draft` photo per ingredient | The ingredient |
| `product_recipes` | What is always in a product, from the bottom to the top: ingredient or question, label, place (`stack` in the dish, `side` beside it), and size. `style` says how it comes apart (`0008`). | The product ID |
| `option_ingredients` | Which ingredient a choice shows | The **name** of the choice |

Nothing is tied to a menu release, so a CSV import or a restored menu keeps it.

Choices are linked by name because the same sauce is a choice in many products:
one link covers all of them. Capital letters and extra spaces do not matter. When
a choice is renamed in the options editor, the CMS links the new name to the same
ingredient. After a CSV import with new names, they must be linked by hand.

## What customers see

- The product endpoint adds `recipe` and `recipeStyle` to the product and `ingredient` to each
  choice, with the approved photo only.
- An approved photo is shown on the choice itself, in every product.
- In the product window, `composeDish.ts` uses photos only when every fixed part
  of the dish has an approved one. Until then the whole dish is drawn.
- With a `style`, the order, places, and sizes that staff chose decide the
  picture (`arrange.ts`); see [How a dish comes apart](#how-a-dish-comes-apart).
  Without one, the drawing is chosen by the product's name, and only ingredients
  that match a part of it show.

A draft is never listed to customers. Its file can be opened only by someone who
knows its random 128-bit address.

## How a dish comes apart

`style` of a recipe:

| Style | Picture |
|---|---|
| `null` | Not set up: the built-in drawing for the product's name |
| `stack` | Layers on top of each other |
| `bowl` | The first part is the bowl, the second its base; the rest lies on top |
| `none` | The finished dish, which does not open |

- `stack` and `bowl` need at least two parts with the place `stack`.
- A part has either an `ingredientId` or an `optionGroup`, the title of one of
  the product's questions. The second kind shows what the customer chose there.
  Capital letters and extra spaces in the title do not matter.
- When a question is renamed or removed, its part is left out for customers and
  the CMS says so. The API does not check the title.
- Every ingredient in the dish needs an approved photo, or every one needs a
  drawing. A product with its own photo needs photos. Until then the dish does
  not open, and the CMS lists what is missing. Saving still works.
- A sauce is spread inside only in a drawn stack. Otherwise its cup is beside
  the dish.

## Starting the library

The CMS works out ingredients, recipes, and links from the drawings customers see
now (`frontend/src/features/cms/foodStudio.ts`), and one button saves them. The
endpoint only adds what is missing, so staff changes are never overwritten and
the pictures on the site stay the same.

## Endpoints

Admins only, under `/api/v1/cms/food-studio`.

| Endpoint | Body | Result |
|---|---|---|
| `GET /` | none | `{ storageReady, ingredients[], recipes[], links[] }` |
| `POST /setup` | `{ ingredients[], recipes[], links[] }` | The library. Adds only what is missing. |
| `POST /ingredients` | `{ name, kind, drawing }` | The ingredient |
| `PATCH /ingredients/{id}` | the same and `updatedAt` | The ingredient |
| `DELETE /ingredients/{id}?updatedAt=` | none | `204`, only when nothing uses it |
| `PUT /ingredients/{id}/photo` | `{ files[], replaces, aiMade }` | Stores a draft. `replaces` is the current draft's ID or `null`. |
| `POST /ingredients/{id}/photo/approve` | `{ photoId }` | The draft becomes the approved photo; the earlier one is deleted |
| `DELETE /ingredients/{id}/photo?photoId=` | none | Removes a draft or the approved photo |
| `PUT /recipes/{productId}` | `{ style, parts[], replaces }`; a part is `{ ingredientId, optionGroup, label, place, size }` | `replaces` is the current recipe's `updatedAt` or `null`. `size` is `small`, `normal`, or `large`. |
| `PUT /option-links` | `{ links: [{ optionName, ingredientId }] }` | A `null` ingredient takes the link away |

Files follow the same rules and storage as [product photos](./photos.md).

| Error | When |
|---|---|
| `409 edit_conflict` | Someone else changed it first |
| `409 ingredient_exists` | The name is taken |
| `409 ingredient_in_use` | A product or choice still uses it |
| `422 unknown_ingredient` | A recipe or link names an ingredient that does not exist |
| `404 recipe_product_not_found` | The product is not on the current menu |

Audit actions: `ingredient.added`, `ingredient.updated`, `ingredient.removed`,
`ingredient.photo_uploaded`, `ingredient.photo_approved`,
`ingredient.photo_removed`, `recipe.updated`, `choices.linked`,
`ingredients.set_up`.
