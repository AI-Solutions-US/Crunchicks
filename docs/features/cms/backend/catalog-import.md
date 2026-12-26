# CSV Catalog Import

Replaces restaurants, menu, prices, and product options from CSV files. Admins
only. Use it in the CMS under **Import** (`/cms/import`): choose files, check
them, review the summary, then import.

Import is for bulk changes. Adding or editing one restaurant or product at a
time from forms is planned for build step 7; see
[`README.md`](./README.md#single-items-and-bulk-import).

## Files

Examples: `frontend/public/templates/`, also linked from the page. The first row
holds the column names; column order does not matter. Files exported from Excel
work, including semicolon-separated ones.

**Restaurants** — adds or updates by `id`.

| Column | Required | Notes |
|---|---|---|
| `name`, `address`, `city`, `state`, `postal_code` | Yes | |
| `id` | No | Lowercase letters, numbers, hyphens. Made from the name when empty, so set it if the name may change. |
| `country`, `timezone` | No | Default `US`, `America/New_York` |
| `latitude`, `longitude` | No | Both or neither. Needed for distance search. |
| `hours` | No | Text shown to customers |
| `status` | No | `open` (default) or `closed` |
| `pickup`, `delivery` | No | `yes` (default) or `no` |

An update replaces every field of the restaurant, so an empty optional cell
returns to its default.

**Menu** — one row per price. This is the complete menu: products that are not
in the file disappear from every restaurant.

| Column | Required | Notes |
|---|---|---|
| `category`, `product`, `price` | Yes | Price like `5.99`. Display order follows the file. |
| `product_id` | No | Made from the product name when empty |
| `description` | No | Needed on one of the product's rows only |
| `variant` | No | For example `Combo`. Default `Regular`. |
| `restaurants` | No | Empty means all. Otherwise restaurant IDs separated by `;`. |
| `available` | No | `yes` (default) or `no` |

To give one restaurant a different price, add a second row for the same variant
with that restaurant's ID. To sell a product in some restaurants only, use rows
that all list restaurant IDs.

**Product options** — one row per choice; requires the menu file.

| Column | Required | Notes |
|---|---|---|
| `product_id`, `group`, `option` | Yes | `group` is the question, for example "Choose a Sauce" |
| `min`, `max` | Yes | How many choices; the same on every row of a group |
| `variant` | No | Empty applies the group to every variant |
| `price_adjustment` | No | Extra cost |
| `default` | No | `yes` preselects the option |
| `list` | No | Name of a [shared list](./shared-choices.md) that gives the choices. Use one row, with `option`, `price_adjustment`, and `default` empty |

A group whose choices are exactly those of a shared list is put on that list, and
the check says so. Importing an older file again therefore keeps lists in use.

Without this file, products that keep their ID keep their current options.

## API

`POST /api/v1/cms/catalog-imports`

```json
{ "restaurantsCsv": "…", "menuCsv": "…", "modifiersCsv": "…",
  "removeMissingRestaurants": false, "dryRun": true }
```

`200` returns `valid`, `applied`, `releaseId`, `errorCount`, up to 100 `errors`
and `warnings` (`file`, `row`, `column`, `message`), and a `summary`. File
problems are part of this result, not an HTTP error. `dryRun` defaults to
`true`. `401` and `403` mean no session or not an admin; `422` means an invalid
combination of files.

## Design

- Files are validated completely before anything is written.
- All writes go in one D1 batch, which is atomic: a failure leaves the current
  data unchanged.
- A menu import creates a new catalog release (`import-v<n>`), points every
  restaurant to it, and marks older releases `retired`. Products and prices
  belong to a release, so older ones stay in D1 as unused history.
- Rows are inserted through `json_each`, so a large menu needs few statements.
- `audit_events` records each import as `catalog.imported`.
- Limits: 5,000 rows and 1.5 million characters per file, 40,000 prices
  (variants × restaurants).

## Limits and open points

- An earlier menu can be restored under **Import** (see
  [`operations.md`](./operations.md#earlier-menus)). Restaurant changes overwrite
  the old values and cannot be restored.
- Images are not part of the files.
- The Workers Free plan allows 10 ms of CPU time per request. Locally an import
  of 6,600 prices took about 190 ms in total, so large imports may need the
  Workers Paid plan. This has not been measured on Cloudflare.
- Whether changes need a second person's approval is undecided.
