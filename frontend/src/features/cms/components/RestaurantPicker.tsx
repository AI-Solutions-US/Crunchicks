import Link from "next/link";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import type { ApiRestaurantListResponse } from "@/src/features/restaurants/types/restaurantApi.types";
import { apiRequest } from "@/src/lib/api/client";

const RESTAURANT_LIMIT = 50;
const SEARCH_FROM = 6;

export type CmsSearchParams = Promise<Record<string, string | string[] | undefined>>;
export type RestaurantSelection = { query?: string; restaurantId?: string };

export async function readRestaurantSelection(
  searchParams: CmsSearchParams,
): Promise<RestaurantSelection> {
  const { q, restaurant } = await searchParams;
  return {
    query: typeof q === "string" && q ? q.slice(0, 120) : undefined,
    restaurantId: typeof restaurant === "string" && restaurant ? restaurant : undefined,
  };
}

/** The chosen restaurant, or the first match. Call only after `requireStaff`. */
export async function loadRestaurantPicker({ query, restaurantId }: RestaurantSelection) {
  const restaurants = await apiRequest<ApiRestaurantListResponse>("/api/v1/restaurants", {
    query: { query, limit: RESTAURANT_LIMIT },
  });
  const selectedId = restaurantId ?? restaurants.items[0]?.id;
  return {
    restaurants,
    selectedId,
    selected: restaurants.items.find((item) => item.id === selectedId),
  };
}

export function RestaurantPicker({
  path,
  query,
  restaurants,
  selectedId,
}: {
  path: string;
  query?: string;
  restaurants: ApiRestaurantListResponse;
  selectedId?: string;
}) {
  // A few restaurants fit in the row of links, so there is nothing to search.
  const searchable = Boolean(query) || restaurants.total > SEARCH_FROM;

  return (
    <div className="space-y-3">
      {searchable ? (
        <form className="flex items-end gap-2">
          <label className="w-full max-w-sm text-sm font-bold text-primary">
            Find a restaurant
            <Input name="q" type="search" defaultValue={query} maxLength={120} placeholder="Name, city, or ZIP code" className="mt-1.5 font-normal" />
          </label>
          <Button type="submit" variant="secondary" className="min-h-12">Search</Button>
        </form>
      ) : null}
      <nav aria-label="Restaurants" className="hide-scrollbar flex gap-6 overflow-x-auto border-b border-border">
        {restaurants.items.map((item) => (
          <Link
            key={item.id}
            href={{ pathname: path, query: { ...(query ? { q: query } : {}), restaurant: item.id } }}
            aria-current={item.id === selectedId ? "page" : undefined}
            className={`-mb-px flex min-h-11 items-center whitespace-nowrap border-b-2 text-sm ${
              item.id === selectedId ? "border-primary font-bold text-primary" : "border-transparent font-medium text-secondary hover:text-primary"
            }`}
          >
            {item.name}
          </Link>
        ))}
      </nav>
      {restaurants.total > restaurants.items.length ? (
        <p className="text-sm text-secondary">
          Showing {restaurants.items.length} of {restaurants.total} restaurants. Search to narrow the list.
        </p>
      ) : null}
      {restaurants.total === 0 ? <p className="text-sm text-secondary">No restaurants found.</p> : null}
    </div>
  );
}
