"use client";

import Link from "next/link";
import { Icon } from "./Icon";
import { useSelectedLocation } from "@/src/features/restaurants/hooks/useSelectedLocation";

type LocationBannerProps = {
  title?: string;
  subtitle?: string;
  actionLabel?: string;
  href?: string;
  callbackPath?: string;
};

export function LocationBanner({
  title = "Choose a Location",
  subtitle = "For availability and prices",
  actionLabel = "See Restaurants",
  href,
  callbackPath = "/menu",
}: LocationBannerProps) {
  const { selectedStore } = useSelectedLocation();
  const destination =
    href ??
    `/store-locator?callbackUrl=${encodeURIComponent(callbackPath)}`;

  const heading = selectedStore ? "Pick Up" : title;
  const detail = selectedStore
    ? `${selectedStore.addressLine}, ${selectedStore.city}, ${selectedStore.state} ${selectedStore.postalCode}`
    : subtitle;
  const action = selectedStore ? "Change" : actionLabel;

  return (
    <Link href={destination} className="block bg-wood text-white transition-colors hover:bg-wood-dark">
      <div className="mx-auto flex max-w-[1120px] items-start justify-between gap-4 px-4 py-3.5">
        <div className="flex items-start gap-2.5">
          <Icon name="location" className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2.2} />
          <div>
            <p className="text-[17px] font-bold leading-6">{heading}</p>
            <p className="text-sm leading-5 text-white/90">
              {selectedStore ? (
                <>
                  Pick Up Later
                  <br />
                  {detail}
                </>
              ) : (
                detail
              )}
            </p>
          </div>
        </div>
        <span className="shrink-0 pt-0.5 text-sm font-bold underline decoration-2 underline-offset-4">
          {action}
        </span>
      </div>
    </Link>
  );
}
