/**
 * Wire types for the Phase 1 restaurant API
 * (`backend/app/features/restaurants/schemas.py`). These mirror the camelCase
 * JSON exactly; UI code uses the mapped `StoreSummary` type instead.
 */
export type ApiRestaurantSummary = {
  id: string;
  name: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  latitude: number | null;
  longitude: number | null;
  status: string;
  orderAheadHours: string;
  distanceMiles?: number | null;
  fulfillment: string[];
  healthRatingUrl?: string | null;
};

export type ApiRestaurantListResponse = {
  items: ApiRestaurantSummary[];
  total: number;
};
