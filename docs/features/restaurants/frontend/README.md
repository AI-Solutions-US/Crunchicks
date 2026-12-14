# Restaurant Discovery Frontend

## Scope

The restaurant discovery feature provides:

- Dialog-style location finder page
- Pickup/delivery mode selection
- Location search
- Simulated near-me action
- Mock restaurant results with distance and hours
- Selection state and callback continuation

The map-based reference locator is documented separately in
[`../store-locator/frontend/README.md`](../store-locator/frontend/README.md).
Keep the current selection/callback contract when adding the map surface.

## Components

- `LocationSelector`: client-side search, fulfillment mode, mock near-me
  notice, selected state, and continue action.
- `RestaurantContainer`: async mock data container.

## Hook

`useLocationSelection` owns the local fulfillment mode, search query,
selected restaurant, and filtered results.

## Data and Service

Mock restaurants are separated from components in `mockRestaurants.ts`.
`getRestaurants(query)` provides an async-compatible search contract.

## Interactions

- Search filters results by restaurant name, address, or city.
- "Use My Location" shows a mock-location notice; it does not request device
  location.
- "Order Here" marks a restaurant as selected and reveals a continue button.
- Continue and close both route to the optional `callbackUrl`, defaulting to
  `/menu`.

## API mode (Phase 1, implemented)

With `NEXT_PUBLIC_DATA_SOURCE=api`, `restaurantService.ts` calls the Phase 1
restaurant API through the shared `apiRequest` adapter and maps
`ApiRestaurantSummary` (`types/restaurantApi.types.ts`) to `StoreSummary`
with `mapApiRestaurant`:

| Service | API call | Notes |
|---|---|---|
| `getRestaurants(query, _, mode)` | `GET /api/v1/restaurants?query=&mode=&limit=50` | Text search; `center` is ignored and coordinates are never sent. |
| `getNearbyStores(_, mode)` | `GET /api/v1/restaurants?mode=&limit=50` | Lists restaurants without distances. |
| `searchLocations(query)` | none | Returns `[]`: no geocoder is approved. |
| `getStoreDetails(id)` | `GET /api/v1/restaurants/{id}` | `restaurant_not_found` → `null`; other errors throw. |

Mapping: `status` other than `"open"` → `"closed"`; unknown fulfillment
values are dropped; `latitude`/`longitude` may be `null` (such restaurants are
listed but not pinned on the stylized map); `distanceMiles` and
`healthRatingUrl` are omitted when `null`.

### Store context cookie

Selecting a restaurant in API mode sets the non-sensitive cookie
`crunchicks_restaurant_id` (`Path=/`, `SameSite=Lax`, 30-day `Max-Age`,
`Secure` on HTTPS) via `services/selectedRestaurantCookie.ts`. The value is a
public restaurant ID only (validated against `[A-Za-z0-9_-]{1,128}`), never an
authorization token. Server components read it with
`services/selectedRestaurant.server.ts` (`next/headers` `cookies()`).
`SelectedLocationProvider` still holds the selected `StoreSummary` in memory;
in API mode it hydrates from the cookie on load via `getStoreDetails` and
clears the cookie when the API returns `restaurant_not_found`. Mock mode does
not write or read the cookie.

## Backend Integration Target

Restaurant search, store details, geocoding, inventory, delivery eligibility,
and address validation are target backend/provider integrations. See
[`../backend/README.md`](../backend/README.md) for responsibilities and
unresolved provider decisions.

## Known Limitations

- API mode: no geocoding or device location, so results have no distances and
  are not proximity-ranked; at most 50 results are requested.
- API mode: restaurant `status` and `orderAheadHours` are displayed as stored
  by the backend demo seed, not evaluated against real hours.

In mock mode, distance and hours are mock values. The near-me action is explicitly
simulated and does not call the browser geolocation API.
