export type FulfillmentMode = "pickup" | "delivery";

/** What customers can choose now. Add "delivery" when it works (issue #40). */
export const offeredFulfillmentModes: readonly FulfillmentMode[] = ["pickup"];

export type LatLng = {
  latitude: number;
  longitude: number;
};

export type GeocodeSuggestion = {
  id: string;
  label: string;
  center: LatLng;
  kind: "zip" | "address" | "place";
};

export type StoreSummary = {
  id: string;
  name: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  /** `null` when the API has no coordinates for the restaurant. */
  latitude: number | null;
  longitude: number | null;
  status: "open" | "closed";
  orderAheadHours: string;
  distanceMiles?: number;
  fulfillment: FulfillmentMode[];
  healthRatingUrl?: string;
};

export type RestaurantLocation = StoreSummary;
