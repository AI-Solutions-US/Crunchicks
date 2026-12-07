import {
  MANHATTAN_CENTER,
  mockGeocodeSuggestions,
  mockRestaurants,
} from "../data/mockRestaurants";
import type {
  FulfillmentMode,
  GeocodeSuggestion,
  LatLng,
  StoreSummary,
} from "../types/restaurant.types";

function distanceInMiles(from: LatLng, to: LatLng) {
  const latitudeDelta = (to.latitude - from.latitude) * 69;
  const longitudeDelta =
    (to.longitude - from.longitude) * 69 * Math.cos((from.latitude * Math.PI) / 180);
  return Math.sqrt(latitudeDelta ** 2 + longitudeDelta ** 2);
}

function withDistance(store: (typeof mockRestaurants)[number], center: LatLng): StoreSummary {
  return {
    ...store,
    distanceMiles: Number(distanceInMiles(center, store).toFixed(1)),
    healthRatingUrl: "/support",
  };
}

export async function getRestaurants(
  query = "",
  center: LatLng = MANHATTAN_CENTER,
  mode?: FulfillmentMode,
): Promise<StoreSummary[]> {
  const normalized = query.trim().toLowerCase();
  const eligible = mode
    ? mockRestaurants.filter((restaurant) => restaurant.fulfillment.includes(mode))
    : mockRestaurants;

  const filtered = normalized
    ? eligible.filter((restaurant) =>
        `${restaurant.name} ${restaurant.addressLine} ${restaurant.city} ${restaurant.state} ${restaurant.postalCode}`
          .toLowerCase()
          .includes(normalized),
      )
    : eligible;

  return filtered.map((restaurant) => withDistance(restaurant, center));
}

export async function searchLocations(query: string): Promise<GeocodeSuggestion[]> {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  const matches = mockGeocodeSuggestions.filter((suggestion) =>
    suggestion.label.toLowerCase().includes(normalized),
  );

  if (matches.length > 0) return matches;

  return [
    {
      id: `query-${normalized.replace(/[^a-z0-9]+/g, "-")}`,
      label: `${query.trim()}, NY, USA`,
      center: MANHATTAN_CENTER,
      kind: "place",
    },
  ];
}

export async function getNearbyStores(
  center: LatLng = MANHATTAN_CENTER,
  mode?: FulfillmentMode,
): Promise<StoreSummary[]> {
  const stores = await getRestaurants("", center, mode);
  return stores.sort(
    (left, right) => (left.distanceMiles ?? 0) - (right.distanceMiles ?? 0),
  );
}

export async function getStoreDetails(storeId: string): Promise<StoreSummary | null> {
  const store = mockRestaurants.find((restaurant) => restaurant.id === storeId);
  return store ? withDistance(store, MANHATTAN_CENTER) : null;
}
