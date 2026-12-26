# CMS: making food pictures with AI

Status: **Built, not yet tried with the real service.** Tests and browser checks
use a stand-in. Only the published site can reach Workers AI.
Code: `backend/app/features/picture_maker/`, `backend/app/pictures/`,
`frontend/src/features/cms/{makePicture,cutOut}.ts`.
Tests: `backend/tests/test_picture_maker_api.py`, `frontend/src/features/cms/cutOut.test.ts`.

## How staff use it

1. **Make with AI** is beside "Choose a photo" for a new product, an existing
   product, a category, a choice, and an ingredient.
2. The picture is made from the name and description on the menu. Staff may add a
   note, and a picture to stay true to: the one customers see now, or their own.
3. They compare the results and use one. Nothing is saved before that.
4. For the exploded view, **What's inside** on the product page makes the missing
   pictures of all layers. Each is a draft until staff approve it.

Pictures made with AI are marked `ai_made`. The CMS lists them, and the product
window tells customers that some pictures are illustrations.

## How a picture stays related to the product

- `prompts.py` puts the name first, then the description as "exactly this and
  nothing else". Sentences about what a combo adds are left out.
- Light, angle, and background are the same for every picture.
- Staff must confirm that it looks like the food they serve. The software cannot
  check this.

## Layers without a background

Ingredients are made on pure blue, a colour food does not have. The browser
removes it (`cutOut.ts`) and crops to the food. When the background is not blue,
staff are asked to make another one.

## Endpoints

Admins only, under `/api/v1/cms/pictures`.

| Endpoint | Body | Result |
|---|---|---|
| `GET /` | none | `{ ready, leftToday }` |
| `POST /` | `{ subject, name, description, details, guide, best }` | `{ image, contentType, leftToday }`. The image is base64 and is not stored. |

`subject` is `dish` or the kind of ingredient. `guide` is a base64 picture of at
most 511 pixels.

| Error | When |
|---|---|
| `429 picture_limit_reached` | 60 were asked for today (`pictures_per_day`), counted in the audit log as `picture.requested`; failed tries count |
| `429 picture_allowance_used` | Cloudflare's free allowance is used up |
| `422 picture_refused` | The service refused the words |
| `502 picture_maker_error` | It failed or did not answer with a picture |
| `503 picture_maker_unavailable` | There is no `AI` binding, as on a local computer |

## Service and cost

Workers AI through the `AI` binding, so there is no key to keep.

| Quality | Model | Free per day, about |
|---|---|---|
| Fast | `@cf/black-forest-labs/flux-2-klein-4b` | 80 |
| Best | `@cf/black-forest-labs/flux-2-klein-9b` | 7 |

The free allowance is 10,000 neurons a day for the whole Cloudflare account. On
the free plan, more requests fail. On the paid plan, they cost $0.011 per 1,000.
