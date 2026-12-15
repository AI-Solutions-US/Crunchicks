import Link from "next/link";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { getRestaurantMenu } from "@/src/features/menu/services/menuService";
import type { ApiRestaurantListResponse } from "@/src/features/restaurants/types/restaurantApi.types";
import { apiRequest } from "@/src/lib/api/client";
import { isApiError } from "@/src/lib/api/errors";
import { requireStaff } from "../services/staffSession.server";
import { CmsTable } from "./CmsTable";

const RESTAURANT_LIMIT = 50;

async function loadMenu(restaurantId: string) {
  try {
    return await getRestaurantMenu(restaurantId);
  } catch (error) {
    if (isApiError(error) && error.code === "restaurant_not_found") return null;
    throw error;
  }
}

/** Read-only view of what the storefront currently serves for one restaurant. */
export async function CmsCatalog({
  query,
  restaurantId,
}: {
  query?: string;
  restaurantId?: string;
}) {
  await requireStaff();
  const restaurants = await apiRequest<ApiRestaurantListResponse>("/api/v1/restaurants", {
    query: { query: query || undefined, limit: RESTAURANT_LIMIT },
  });
  const selectedId = restaurantId ?? restaurants.items[0]?.id;
  const menu = selectedId ? await loadMenu(selectedId) : null;
  const selected = restaurants.items.find((item) => item.id === selectedId);
  const rows = (menu?.sections ?? []).flatMap((section) =>
    section.items.map((item) => [
      item.name,
      section.category.name,
      item.price === 0 && !item.available ? "—" : `$${item.price.toFixed(2)}`,
      item.available ? "Available" : "Unavailable",
    ]),
  );

  return (
    <div className="space-y-6">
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
              href={{ pathname: "/cms/products", query: { ...(query ? { q: query } : {}), restaurant: item.id } }}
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
        {restaurants.total === 0 ? (
          <p className="text-sm text-secondary">No restaurants found.</p>
        ) : null}
      </Card>
      {selectedId ? (
        <CmsTable
          title={selected?.name ?? "Products"}
          description={rows.length > 0 ? "Lowest price of each product, as shown on the storefront." : "This restaurant has no menu."}
          headers={["Product", "Category", "From", "Status"]}
          rows={rows}
        />
      ) : null}
    </div>
  );
}
