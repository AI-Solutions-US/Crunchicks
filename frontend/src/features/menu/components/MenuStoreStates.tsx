import Link from "next/link";
import { Icon } from "@/src/components/shared/Icon";

function storeLocatorHref(callbackPath: string) {
  return `/store-locator?callbackUrl=${encodeURIComponent(callbackPath)}`;
}

/**
 * API mode: shown when no restaurant is selected (or the selected restaurant
 * no longer exists). Menus are store-scoped, so no default store is assumed.
 */
export function ChooseRestaurantState({
  callbackPath = "/menu",
  reason = "not-selected",
}: {
  callbackPath?: string;
  reason?: "not-selected" | "not-found";
}) {
  return (
    <div className="mx-auto flex min-h-[50vh] w-full max-w-xl flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <Icon name="location" className="h-8 w-8 text-brand" />
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-primary">
          Choose a restaurant to see its menu
        </h1>
        <p className="text-sm leading-6 text-secondary">
          {reason === "not-found"
            ? "The restaurant you selected is no longer available. Please choose another restaurant."
            : "Menus, prices, and availability are specific to each restaurant."}
        </p>
      </div>
      <Link
        href={storeLocatorHref(callbackPath)}
        className="inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-6 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
      >
        Find a Restaurant
      </Link>
    </div>
  );
}

/** API mode: the restaurant has no published menu (empty sections). */
export function EmptyMenuState({
  callbackPath = "/menu",
}: {
  callbackPath?: string;
}) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-6 py-16 text-center">
      <div className="space-y-2">
        <h2 className="text-xl font-bold text-primary">
          No menu is available for this restaurant yet
        </h2>
        <p className="text-sm leading-6 text-secondary">
          This restaurant has not published a menu. Please try another
          restaurant.
        </p>
      </div>
      <Link
        href={storeLocatorHref(callbackPath)}
        className="inline-flex min-h-11 items-center justify-center rounded-full border border-brand px-6 text-sm font-bold text-brand transition-colors hover:bg-cream"
      >
        Change Restaurant
      </Link>
    </div>
  );
}
