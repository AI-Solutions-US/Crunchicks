import { LocationSelector } from "../components/LocationSelector";
import type { FulfillmentMode } from "../types/restaurant.types";

export async function RestaurantContainer({
  callbackUrl,
  mode = "pickup",
}: {
  callbackUrl?: string;
  mode?: FulfillmentMode;
}) {
  return <LocationSelector callbackUrl={callbackUrl} initialMode={mode} />;
}
