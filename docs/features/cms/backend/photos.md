# CMS: product and category photos

Status: **Done** (issues #19 and #20). Customers see a photo as soon as it is
saved; see the [menu frontend](../../menu/frontend/README.md). Code: `backend/app/features/photos/`, `backend/app/storage/media.py`.
Tests: `backend/tests/test_photos_api.py`, `backend/tests/test_media_storage.py`.

## How it works

1. The CMS makes up to three sizes of the chosen photo in the browser (longest
   side 400, 800, and 1600 pixels) and uploads them together. Drawing the photo
   again also drops hidden data such as the place it was taken. No paid image
   service is needed. Code: `frontend/src/features/cms/preparePhoto.ts`.
2. The API checks each file, stores the files, then saves the photo and its
   audit event in one batch.
3. Files are served from `/api/v1/media/{photoId}/{name}` with a one-year
   cache. Every upload gets a new `photoId`, so a cached copy is never stale.

A photo belongs to a product or category **ID**, not to a menu release, so it
survives a CSV import and a restored menu.

## Endpoints

Admins only, under `/api/v1/cms/photos`. `targetType` is `product` or `category`.

| Endpoint | Body | Result |
|---|---|---|
| `GET /` | none | `{ storageReady, items[] }` |
| `PUT /{targetType}/{targetId}` | `{ altText, replaces, files[] }` | The photo. `replaces` is the current photo's ID, or `null` when there is none. `files` are 1-4 base64 images of the same photo in different widths. |
| `PATCH /{targetType}/{targetId}` | `{ photoId, altText }` | The photo with its new description |
| `DELETE /{targetType}/{targetId}?photoId=` | none | `204`. The files are deleted too. |

`GET /api/v1/media/{photoId}/{name}` is public.

| Error | When |
|---|---|
| `422 invalid_photo` | Not a complete JPEG, PNG, or still WebP (judged by content, not by name), over 2400 pixels, under 300 pixels, or sizes that do not match |
| `413 photo_too_large` | All sizes together are over 4 MB |
| `404 photo_target_not_found` | The item is not on the current menu |
| `409 edit_conflict` | Someone else changed the photo first |
| `503 media_storage_unavailable` | There is no photo storage here |

Menu responses list the photo in `mediaRefs` of each product and category:
`[{ photoId, alt, aiMade, files: [{ url, width, height }] }]`, smallest first.
`aiMade` marks a picture from the [picture maker](./picture-maker.md).

Audit actions: `photo.added`, `photo.replaced`, `photo.described`,
`photo.removed`.

## Storage

| Where | Storage |
|---|---|
| Cloudflare with R2 | R2 bucket `crunchicks-media`, binding `MEDIA` in `backend/wrangler.jsonc` |
| Cloudflare without R2 | The D1 table `media_files` |
| Local, tests, Compose | A `media` folder next to the local database file |
| Local API with the remote database | None: uploads answer `503` |

Switching R2 on: in the Cloudflare dashboard open **R2 Object Storage**, accept
the plan, and deploy again. The deploy script creates the bucket. The build's
API token needs `Account > Workers R2 Storage > Edit`.

While R2 is off the script deploys the API without the bucket, and photos are
kept in the database. D1 allows 500 MB on the free plan, and a photo takes about
0.5 MB, so this is for the start, not for good. After R2 is on, new photos go
there and earlier ones are still read from the database. If photos are stored in
R2 and it cannot be reached, the deploy stops, so photos never disappear.
