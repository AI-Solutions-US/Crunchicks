# CMS: Food Studio ingredients and recipes

Status: **Done** (issue #64), the first part of the Food Studio (#68). Preparing
photos with AI (#65, #66) and arranging the exploded view (#67) follow.
Code: `backend/app/features/ingredients/`. Tests: `backend/tests/test_ingredients_api.py`.

## What is stored

| Table | Holds | Tied to |
|---|---|---|
| `food_ingredients` | Name, kind, and the drawing shown until a photo is approved | Its own ID |
| `food_ingredient_photos` | At most one `approved` and one `draft` photo per ingredient | The ingredient |
| `product_recipes` | What is always in a product, from the bottom to the top: ingredient, label, and place (`stack` in the dish, `side` beside it) | The product ID |
| `option_ingredients` | Which ingredient a choice shows | The **name** of the choice |

Nothing is tied to a menu release, so a CSV import or a restored menu keeps it.

Choices are linked by name because the same sauce is a choice in many products:
one link covers all of them. Capital letters and extra spaces do not matter. The
cost: a renamed choice must be linked again.

## What customers see

- The product endpoint adds `recipe` to the product and `ingredient` to each
  choice, with the approved photo only.
- `composeDish.ts` puts an approved photo in place of the matching drawing, in
  every product with that ingredient, and on the choice itself.
- Without an approved photo nothing changes: the drawings stay.
- Not yet: an ingredient without a matching drawing in the product, and the
  order and place of parts, are stored but shown only once #67 is built. The
  sauce spread inside a sandwich or wrap stays a drawing.

A draft is never listed to customers. Its file can be opened only by someone who
knows its random 128-bit address.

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
| `PUT /ingredients/{id}/photo` | `{ files[], replaces }` | Stores a draft. `replaces` is the current draft's ID or `null`. |
| `POST /ingredients/{id}/photo/approve` | `{ photoId }` | The draft becomes the approved photo; the earlier one is deleted |
| `DELETE /ingredients/{id}/photo?photoId=` | none | Removes a draft or the approved photo |
| `PUT /recipes/{productId}` | `{ parts[], replaces }` | `replaces` is the current recipe's `updatedAt` or `null` |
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
