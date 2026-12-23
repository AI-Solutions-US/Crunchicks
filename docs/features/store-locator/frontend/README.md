# Store Locator Frontend

## Status

Implemented. The local store locator renders a mock map with typed store
coordinates, search suggestions, mock-location fallback, responsive list view,
and shared selected-store state. The sections below remain the observed
reference contract.

## Evidence

- Route: `https://www.popeyes.com/store-locator`
- Entry points observed:
  - Header `Restaurants`.
  - Homepage/menu `Choose a Location` / `See Restaurants`.
  - Bag `Change Restaurant`.
- Chrome/Playwright session: `popeyes`, desktop `1440x900`, mobile `390x844`.
- Screenshots:
  - `screenshots/reference/popeyes-store-locator-empty-desktop-1440x900.png`
  - `screenshots/reference/popeyes-store-locator-results-desktop-1440x900.png`
  - `screenshots/reference/popeyes-store-locator-results-selected-desktop-1440x900.png`
  - `screenshots/reference/popeyes-store-locator-mobile-390x844.png`

## Layout

### Desktop `1440x900`

- Locator is a modal/dialog over the storefront:
  - Backdrop/drawer: `1440x900`.
  - Dialog: `x=280 y=23 w=880 h=855`.
- Left side is map; right side is results.
  - Map canvas: `x=280 y=109 w=480 h=769`.
  - Search input: `x=292 y=137 w=456 h=48`.
  - Search button: `48x48` at `x=700 y=137`.
  - Near-me button: `48x48`, `aria-label="Near me"`, at `x=700 y=822`.
  - Results column begins around `x=772`; result card width `376`.
- Fulfillment strip above map: `Pick Up` and `Switch to Delivery`.
- Warning line: `Restaurant changes may affect prices or availability.`

### Mobile `390x844`

- Dialog: `x=1 y=18 w=388 h=825`.
- Map canvas: `x=1 y=98 w=388 h=745`.
- Search collapses to a `32x48` input area plus icon controls.
- `List View` toggle: `84x28` at `x=293 y=597`.
- Result card width is about `358`; `Pick Up Here` button remains `120x37`.
- Bottom navigation remains visible behind the locator shell.

## Components

- `LocationDialog`: modal shell with close button `36x36` and backdrop.
- `FulfillmentSwitch`: `Pick Up` / `Switch to Delivery`.
- `LocationSearch`: search input, search action, near-me action.
- `MapSurface`: MapKit-style canvas with clickable-looking restaurant pins.
  Use a provider-agnostic adapter in the local app.
- `ResultList`: scrollable list of restaurant cards.
- `RestaurantResultCard`: address, distance/hours/status, and `Pick Up Here`.
- `ListViewToggle`: mobile control to switch map/list emphasis.
- `SelectedStoreBanner`: shown after selection on menu/bag pages.

## Observed interactions

- With no search/no location, the reference showed `No Nearby Locations` and
  `No nearby locations were found. Try entering a new address or city by tapping
  the magnifying glass.`
- Typing `10001` produced geocoder-style suggestions. Selecting `10001 New York,
  NY, USA` populated 30 nearby restaurants.
- Result cards show:
  - Street address.
  - City/state/ZIP.
  - `Currently Closed` or open state.
  - `Order Ahead` hours.
  - `Pick Up Here` button.
- Clicking `Pick Up Here` on `358 7th Ave` closed the locator and navigated to
  `/menu`. The menu then showed:
  `Pick Up Pick Up Later Change 358 7th Ave, New York, 10001`.
- Selecting a store affects product availability. The user-provided product URL
  was unavailable before selection and rendered the full customizer afterward.
- `Near me` control was visible but not activated during inspection.
- Map pins were visible in the MapKit canvas, but direct pin clicking was not
  verified because pins are canvas annotations rather than DOM buttons.

## Current UI shape and backend mapping

```ts
type StoreSummary = {
  id: string;
  name?: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  latitude: number | null; // null when the API has no coordinates
  longitude: number | null;
  status: "open" | "closed";
  orderAheadHours: string;
  distanceMiles?: number;
};

type LocatorState = {
  fulfillment: "pickup" | "delivery";
  query: string;
  suggestions: GeocodeSuggestion[];
  results: StoreSummary[];
  selectedStoreId?: string;
  mapViewport: MapViewport;
};
```

Target service contracts:

```ts
searchLocations(query): Promise<GeocodeSuggestion[]>;
getNearbyStores(center, radius): Promise<StoreSummary[]>;
getStoreDetails(storeId): Promise<StoreSummary>;
```

The current demo uses mock data. Do not request real geolocation in the current
demo. The target restaurant/location API and
provider boundary are documented in
[`../../restaurants/backend/README.md`](../../restaurants/backend/README.md).
Request browser geolocation only under the approved privacy and permission
behavior.

## Known limitations and uncertainties

- Map provider is Apple MapKit in the reference (`mk-map-view`, `syrup-canvas`).
  The local implementation should avoid copying protected map assets and can
  use a neutral provider adapter or stylized static map placeholder.
- Exact pin click behavior, map zoom/pan behavior, and selected-pin styling were
  not verified.
- Delivery-mode locator results were not inspected.
- Distance labels were not visible in the observed result rows.
- Search suggestions came from a geocoder and included non-restaurant addresses;
  do not treat them as store records.

## Implementation

- Route: `frontend/app/store-locator/page.tsx` awaits `searchParams` inside
  `Suspense`, parses `callbackUrl` and `mode`, and renders `RestaurantContainer`.
- Components:
  - `LocationSelector` is the client dialog: fulfillment switch, search field,
    suggestions, Near me control, mock-location status, responsive list toggle,
    and results panel.
  - `MapSurface` is a neutral CSS map with typed pin positions derived from
    store coordinates, fitted to the listed stores in any city; no map provider
    or geolocation API is used.
  - `RestaurantResultCard` renders store name, address, status, hours, distance,
    health-rating link, and pickup selection button.
- Hook: `useLocationSelection` owns query debounce, suggestions, results,
  selected store, mock-location flag, list view, and fulfillment filtering.
- Shared state: `SelectedLocationProvider` stores the selected `StoreSummary` in
  memory and is consumed by `LocationBanner` and the bag pickup-details section.
- Services: `searchLocations`, `getNearbyStores`, and `getRestaurants` are async
  mock functions in `restaurantService.ts`; `getNearbyStores` sorts by computed
  distance from `MANHATTAN_CENTER`.
- `Near me` uses the documented mock fallback and announces
  `Using a mock location nearby. No device location is requested.` No device
  permissions are requested.
- API mode (`NEXT_PUBLIC_DATA_SOURCE=api`, Phase 1): no geocoding or map
  provider is approved, so the search field becomes a restaurant text search
  (backend `query` matches name, address, city, state, and ZIP) for the selected
  pickup/delivery `mode`, debounced 250 ms; no geocoder suggestions are shown.
  All restaurants are listed as soon as the finder opens, and an empty search
  shows them all again. Phones start on the list, where a restaurant is picked.
  The target ("Near me") button is relabelled "Show all restaurants" and lists
  restaurants for the mode without distances, announcing that no device
  location is used. `MANHATTAN_CENTER` is never sent or presented as the
  user's location. The panel heading is "Restaurants", shows `Searching…`
  while loading, a "Find a Restaurant" prompt before any search, "No
  Restaurants Found" for empty results, and a "Restaurants unavailable" alert
  with "Try again" on API failure (no mock fallback). Picking a restaurant also
  writes the `crunchicks_restaurant_id` store-context cookie before navigating
  to `callbackUrl` (see
  [`../../restaurants/frontend/README.md`](../../restaurants/frontend/README.md)).
  It then calls `router.refresh()` before `router.push`, because menu payloads
  already in the client router cache were rendered for the previous (or no)
  store; without it the menu kept showing "Choose a restaurant" until a reload.
  Verified in Playwright on 2026-12-13 against the seeded local D1 backend:
  search `10018` → pick W 40th St → `/menu` shows that store's categories;
  Loaded Fries blocks Add to Bag until Protein and two Dipping Sauces are
  chosen, refuses a third sauce, adds Lamb's `+$3.00` (`$13.89`), and the
  backend `configuration-check` accepts the same selection.
  Map pins still use the stylized Manhattan projection and are illustrative
  only; restaurants without coordinates are listed but not pinned.
- Verified with Playwright at `1440x900` and `390x844`: dialog, mock location,
  map pins, result cards, picking `358 7th Ave`, callback navigation to `/menu`,
  and selected-store banner.
