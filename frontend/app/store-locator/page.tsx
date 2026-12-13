import { Suspense } from "react";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { RestaurantContainer } from "@/src/features/restaurants";
import type { FulfillmentMode } from "@/src/features/restaurants/types/restaurant.types";

type LocatorSearchParams = {
  callbackUrl?: string | string[];
  mode?: string | string[];
};

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

async function LocationContent({
  searchParams,
}: {
  searchParams: Promise<LocatorSearchParams>;
}) {
  const params = await searchParams;
  const callbackUrl = firstValue(params.callbackUrl);
  const requestedMode = firstValue(params.mode);
  const mode: FulfillmentMode = requestedMode === "delivery" ? "delivery" : "pickup";

  return (
    <RestaurantContainer callbackUrl={callbackUrl} mode={mode} />
  );
}

export default function StoreLocatorPage({
  searchParams,
}: {
  searchParams: Promise<LocatorSearchParams>;
}) {
  return (
    <Suspense fallback={<LoadingState label="Loading locations" size="inline" />}>
      <LocationContent searchParams={searchParams} />
    </Suspense>
  );
}
