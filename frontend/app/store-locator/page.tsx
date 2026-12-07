import { Suspense } from "react";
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
    <Suspense
      fallback={<div className="p-8 text-secondary">Loading locations...</div>}
    >
      <LocationContent searchParams={searchParams} />
    </Suspense>
  );
}
