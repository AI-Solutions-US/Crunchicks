import Link from "next/link";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import type { ApiRestaurantListResponse } from "@/src/features/restaurants/types/restaurantApi.types";
import { apiRequest } from "@/src/lib/api/client";

const RESTAURANT_LIMIT = 50;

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
  return (
    <Card className="p-5">
      <form className="flex flex-wrap items-end gap-3">
        <label className="grow text-sm font-bold text-primary">
          Find a restaurant
          <Input name="q" type="search" defaultValue={query} maxLength={120} placeholder="Name, city, or ZIP code" className="mt-2 font-normal" />
        </label>
        <Button type="submit" variant="secondary">Search</Button>
      </form>
      <nav aria-label="Restaurants" className="mt-4 flex flex-wrap gap-2">
        {restaurants.items.map((item) => (
          <Link
            key={item.id}
            href={{ pathname: path, query: { ...(query ? { q: query } : {}), restaurant: item.id } }}
            aria-current={item.id === selectedId ? "page" : undefined}
            className={`rounded-full border px-4 py-2 text-sm font-bold ${item.id === selectedId ? "border-brand text-brand" : "border-border text-primary hover:border-brand"}`}
          >
            {item.name}
          </Link>
        ))}
      </nav>
      {restaurants.total > restaurants.items.length ? (
        <p className="mt-3 text-sm text-secondary">
          Showing {restaurants.items.length} of {restaurants.total} restaurants. Search to narrow the list.
        </p>
      ) : null}
      {restaurants.total === 0 ? <p className="text-sm text-secondary">No restaurants found.</p> : null}
    </Card>
  );
}
