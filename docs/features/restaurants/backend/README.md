# Restaurants and Store Discovery Backend

## Status

The public read API described here is implemented. Admins add and edit restaurants
and set their hours in the CMS; see
[catalog editing](../../cms/backend/catalog-editing.md). The backend exposes bounded restaurant
discovery and restaurant summary endpoints through feature-owned repository
ports and a Cloudflare D1 repository. Geocoding, address validation, delivery-service
areas, and provider-backed distance estimates remain unresolved; the current
API accepts explicit latitude/longitude and computes straight-line Haversine
distance for demo/read use only.

## Implemented API

### `GET /api/v1/restaurants`

Optional query parameters:

- `query` — case-insensitive text match against the restaurant name and address
  fields; maximum 120 characters.
- `latitude` and `longitude` — must be supplied together. When present, results
  are sorted by Haversine distance and include `distanceMiles`.
- `mode` — `pickup` or `delivery`; filters on the restaurant's `serviceModes`.
- `limit` — 1–50, default 20.

Response:

```json
{
  "items": [
    {
      "id": "7th-ave",
      "name": "Crunchicks 7th Ave",
      "addressLine": "358 7th Ave",
      "city": "New York",
      "state": "NY",
      "postalCode": "10001",
      "latitude": 40.7506,
      "longitude": -73.9897,
      "status": "closed",
      "orderAheadHours": "10:30 AM - 11:00 PM EST",
      "distanceMiles": 0.29,
      "fulfillment": ["pickup", "delivery"],
      "healthRatingUrl": null
    }
  ],
  "total": 3
}
```

`total` is the full filtered count; `items` is bounded by `limit`. Supplying
only one coordinate returns `400 invalid_coordinates`. When coordinates are
present, the service evaluates at most 200 matching restaurants before sorting,
so a larger dataset would need a provider-backed or database-backed distance
query.

### `GET /api/v1/restaurants/{restaurant_id}`

Returns the same restaurant shape. An unknown identifier returns
`404 restaurant_not_found` in the shared error envelope.

## Persistence mapping

The `restaurants` table is defined in
`backend/migrations/0001_phase1_catalog.sql` (see the
[D1 persistence doc](../../foundation/backend/database/README.md)).

- `restaurants.id` is the public string `id`.
- `address_line`, `city`, `state`, and `postal_code` map to the camelCase
  response fields.
- `latitude`/`longitude` map directly; both or neither must be set.
- `service_modes_json` maps to `fulfillment`; the `mode` filter matches an
  element of that JSON array.
- `orderAheadHours` comes from the restaurant's ordering hours
  (`restaurant_ordering.hours_json`, set by an admin in the CMS), formatted by
  `app/features/restaurants/hours.py`. When every day has the same hours it
  shows one range ("10:30 AM - 11:00 PM EST"). Otherwise it groups
  consecutive days ("Mon–Fri 10:30 AM - 11:00 PM, Sat–Sun 11:00 AM - 10:00 PM
  EST"). Closed days are left out. Without ordering hours, it falls back to
  the first non-empty `hours[].display` or `hours[].label` in the CSV
  `restaurants.hours_json`.
- Results are ordered by `name`, then `id`. `total` counts all matches before
  `limit`.
- The provider-neutral `RestaurantRecord` is defined in
  `backend/app/features/restaurants/models.py`; `D1RestaurantRepository`
  owns the SQL and row mapping.

## Demo data

The Phase 1 D1 seed (`python -m scripts.d1.seed_phase1`) creates three demo stores (`7th-ave`, `w-40th`, and
`astoria`) from the existing frontend mock evidence. All three use the shared
`phase1-demo-v1` release. Their `status` remains `closed` because that is what
the mock evidence records; the menu endpoints do not gate reads on open status.

## Responsibilities

- Search restaurants by supported location input and return normalized results.
- Return restaurant details, opening/order-ahead information, and supported
  fulfillment modes.
- Determine pickup/delivery eligibility from authoritative restaurant and
  address data.
- Provide stable restaurant IDs for menu, cart, quote, order, and CMS
  relationships.

## Operations to contract

- Search/resolve a customer location.
- Find nearby restaurants for a normalized location and requested radius.
- Read a restaurant's public details and operating status.
- Check pickup/delivery eligibility for a restaurant and delivery address.

Requests and responses must be typed, bounded, and documented under the
versioned API in
[`../../../architecture/system-integration.md`](../../../architecture/system-integration.md).
Do not treat geocoder suggestions as restaurant records.

## Rules

- The backend is authoritative for restaurant identity, availability, hours,
  and fulfillment eligibility.
- Keep provider calls behind backend adapters; do not expose provider keys to
  the browser.
- Do not claim a location, fee, delivery estimate, or eligibility result from
  mock data in a production flow.
- Preserve `callbackUrl` as frontend navigation state only; it is not an
  authorization or backend resource identifier.

## Dependencies and unresolved decisions

- Geocoding/maps provider, location search policy, radius, ranking, and
  geolocation consent are undecided.
- Delivery partner, address validation, service areas, fees, hours, and
  estimated delivery policy are undecided.
- Multi-store cart behavior is user-reported but not verified; confirm whether
  one cart may reference several restaurant IDs.
- Decide which restaurant fields are public and which require an authenticated
  CMS role.

Current frontend evidence and mock limitations are in
[`../frontend/README.md`](../frontend/README.md) and
[`../../store-locator/frontend/README.md`](../../store-locator/frontend/README.md).

## Known limitations

- No geocoding, address validation, service-area, fee, delivery-time, or
  provider-route integration exists.
- Distance is straight-line Haversine miles, rounded to two decimals, not a
  driving distance or delivery estimate.
- Text search uses escaped, case-insensitive SQL `LIKE` over name, address
  line, city, state, and postal code (user `%`/`_` are literal). It is bounded
  by `limit`/`MAX_DISTANCE_CANDIDATES` but is not a production search index.
- Restaurant status is returned as stored; open/closed evaluation against hours
  and timezone is not implemented.
- The demo stores intentionally reuse the frontend mock addresses and hours;
  they are not verified operating locations. The real Rochester restaurants are in
  [`backend/catalog/`](../../../../backend/catalog/README.md#restaurants).

## Tests

`backend/tests/test_restaurants_api.py` covers distance sorting, partial
coordinate rejection, not-found handling, camelCase route payloads, the shared
error envelope, and OpenAPI paths. `backend/tests/test_phase1_d1_api.py` exercises
search, mode filtering, limits, distance sorting, and not-found handling
against a migrated and seeded local D1 file.
