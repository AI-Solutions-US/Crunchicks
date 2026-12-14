import { apiRequest } from "@/src/lib/api/client";
import { getDataSource, mockService } from "@/src/lib/api/dataSource";
import { isApiError } from "@/src/lib/api/errors";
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
import type {
  ApiRestaurantListResponse,
  ApiRestaurantSummary,
} from "../types/restaurantApi.types";

/** Backend maximum for `GET /api/v1/restaurants?limit=`. */
const API_RESTAURANT_LIMIT = 50;
/** Backend maximum length for the `query` parameter. */
const API_QUERY_MAX_LENGTH = 120;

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

function isFulfillmentMode(value: string): value is FulfillmentMode {
  return value === "pickup" || value === "delivery";
}

/** Maps the API restaurant shape to the UI `StoreSummary` shape. */
export function mapApiRestaurant(restaurant: ApiRestaurantSummary): StoreSummary {
  return {
    id: restaurant.id,
    name: restaurant.name,
    addressLine: restaurant.addressLine,
    city: restaurant.city,
    state: restaurant.state,
    postalCode: restaurant.postalCode,
    latitude: restaurant.latitude,
    longitude: restaurant.longitude,
    status: restaurant.status === "open" ? "open" : "closed",
    orderAheadHours: restaurant.orderAheadHours,
    fulfillment: restaurant.fulfillment.filter(isFulfillmentMode),
    ...(typeof restaurant.distanceMiles === "number"
      ? { distanceMiles: restaurant.distanceMiles }
      : {}),
    ...(restaurant.healthRatingUrl
      ? { healthRatingUrl: restaurant.healthRatingUrl }
      : {}),
  };
}

/**
 * API mode: text search against restaurant name/address/city/state/ZIP.
 * No geocoder is approved, so coordinates are never sent and results carry no
 * distance unless the backend supplies one.
 */
async function listApiRestaurants(
  query: string,
  mode?: FulfillmentMode,
): Promise<StoreSummary[]> {
  const normalized = query.trim().slice(0, API_QUERY_MAX_LENGTH);
  const response = await apiRequest<ApiRestaurantListResponse>(
    "/api/v1/restaurants",
    {
      query: {
        query: normalized || undefined,
        mode,
        limit: API_RESTAURANT_LIMIT,
      },
    },
  );

  return response.items.map(mapApiRestaurant);
}

export async function getRestaurants(
  query = "",
  center: LatLng = MANHATTAN_CENTER,
  mode?: FulfillmentMode,
): Promise<StoreSummary[]> {
  if (getDataSource() === "api") {
    // `center` is intentionally ignored: it is a mock location, not the user's.
    return listApiRestaurants(query, mode);
  }

  return mockService("restaurants.getRestaurants", () => {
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
  });
}

/**
 * Mock-only geocoder suggestions. API mode has no approved geocoding provider,
 * so it returns no suggestions; callers search restaurants by text instead.
 */
export async function searchLocations(query: string): Promise<GeocodeSuggestion[]> {
  if (getDataSource() === "api") {
    return [];
  }

  return mockService("restaurants.searchLocations", () => {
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
  });
}

/**
 * Mock mode sorts by distance from a mock center. API mode lists restaurants
 * for the mode without distances, because no device location or geocoder is
 * used.
 */
export async function getNearbyStores(
  center: LatLng = MANHATTAN_CENTER,
  mode?: FulfillmentMode,
): Promise<StoreSummary[]> {
  if (getDataSource() === "api") {
    return listApiRestaurants("", mode);
  }

  return mockService("restaurants.getNearbyStores", async () => {
    const stores = await getRestaurants("", center, mode);
    return stores.sort(
      (left, right) => (left.distanceMiles ?? 0) - (right.distanceMiles ?? 0),
    );
  });
}

export async function getStoreDetails(storeId: string): Promise<StoreSummary | null> {
  if (getDataSource() === "api") {
    try {
      const restaurant = await apiRequest<ApiRestaurantSummary>(
        `/api/v1/restaurants/${encodeURIComponent(storeId)}`,
      );
      return mapApiRestaurant(restaurant);
    } catch (error) {
      if (isApiError(error) && error.code === "restaurant_not_found") {
        return null;
      }
      throw error;
    }
  }

  return mockService("restaurants.getStoreDetails", () => {
    const store = mockRestaurants.find((restaurant) => restaurant.id === storeId);
    return store ? withDistance(store, MANHATTAN_CENTER) : null;
  });
}
