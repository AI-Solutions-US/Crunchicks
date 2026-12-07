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

## Future Integration

Real geolocation, restaurant inventory, delivery eligibility, and address
validation require backend or provider APIs.

## Known Limitations

Distance and hours are mock values. The near-me action is explicitly
simulated and does not call the browser geolocation API.
