/**
 * Store context shared between the browser (restaurant selection) and server
 * components (store-scoped menu reads). The value is a public restaurant ID,
 * not a credential or authorization token.
 */
export const SELECTED_RESTAURANT_COOKIE = "crunchicks_restaurant_id";

const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const RESTAURANT_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

export function normalizeRestaurantId(
  value: string | null | undefined,
): string | null {
  const trimmed = value?.trim();
  return trimmed && RESTAURANT_ID_PATTERN.test(trimmed) ? trimmed : null;
}

function secureAttribute() {
  return typeof window !== "undefined" && window.location.protocol === "https:"
    ? "; Secure"
    : "";
}

/** Browser-only: remember the selected restaurant for server-rendered menus. */
export function persistSelectedRestaurantId(restaurantId: string) {
  const normalized = normalizeRestaurantId(restaurantId);
  if (!normalized || typeof document === "undefined") return;

  document.cookie = `${SELECTED_RESTAURANT_COOKIE}=${encodeURIComponent(
    normalized,
  )}; Path=/; Max-Age=${MAX_AGE_SECONDS}; SameSite=Lax${secureAttribute()}`;
}

/** Browser-only: forget a selection (for example after `restaurant_not_found`). */
export function clearSelectedRestaurantId() {
  if (typeof document === "undefined") return;

  document.cookie = `${SELECTED_RESTAURANT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secureAttribute()}`;
}

/** Browser-only: read the persisted restaurant ID, if any. */
export function readSelectedRestaurantIdFromDocument(): string | null {
  if (typeof document === "undefined") return null;

  const prefix = `${SELECTED_RESTAURANT_COOKIE}=`;
  const entry = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  if (!entry) return null;

  try {
    return normalizeRestaurantId(decodeURIComponent(entry.slice(prefix.length)));
  } catch {
    return null;
  }
}
