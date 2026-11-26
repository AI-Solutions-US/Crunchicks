export type FulfillmentMode = "pickup" | "delivery";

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
  latitude: number;
  longitude: number;
  status: "open" | "closed";
  orderAheadHours: string;
  distanceMiles?: number;
  fulfillment: FulfillmentMode[];
  healthRatingUrl?: string;
};

export type RestaurantLocation = StoreSummary;
