import { getDataSource } from "@/src/lib/api/dataSource";
import { isApiError } from "@/src/lib/api/errors";
import { readSelectedRestaurantId } from "@/src/features/restaurants/services/selectedRestaurant.server";

export type StoreScopedResult<T> =
  | { status: "ready"; data: T; restaurantId: string | null }
  | { status: "restaurant-required"; reason: "not-selected" | "not-found" };

/**
 * Server-component helper for store-scoped menu reads.
 *
 * - Mock mode: runs `load(undefined)` without touching cookies, so mock routes
 *   stay statically prerenderable and unchanged.
 * - API mode: reads the selected restaurant cookie. With no selection, or when
 *   the API reports `restaurant_not_found`, returns `restaurant-required`
 *   instead of choosing a default store. Every other error propagates to the
 *   route error boundary; nothing falls back to mock data.
 */
export async function loadForSelectedRestaurant<T>(
  load: (restaurantId: string | undefined) => Promise<T>,
): Promise<StoreScopedResult<T>> {
  if (getDataSource() !== "api") {
    return { status: "ready", data: await load(undefined), restaurantId: null };
  }

  const restaurantId = await readSelectedRestaurantId();
  if (!restaurantId) {
    return { status: "restaurant-required", reason: "not-selected" };
  }

  try {
    return { status: "ready", data: await load(restaurantId), restaurantId };
  } catch (error) {
    if (isApiError(error) && error.code === "restaurant_not_found") {
      return { status: "restaurant-required", reason: "not-found" };
    }
    throw error;
  }
}
