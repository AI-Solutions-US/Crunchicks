import { cookies } from "next/headers";
import {
  normalizeRestaurantId,
  SELECTED_RESTAURANT_COOKIE,
} from "./selectedRestaurantCookie";

/**
 * Server-component helper: reads the restaurant chosen in the store locator.
 * Calling this makes the rendering route dynamic, so only call it in API mode.
 */
export async function readSelectedRestaurantId(): Promise<string | null> {
  const cookieStore = await cookies();
  return normalizeRestaurantId(cookieStore.get(SELECTED_RESTAURANT_COOKIE)?.value);
}
