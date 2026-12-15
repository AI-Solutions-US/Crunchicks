import type { CartItem } from "../types/cart.types";

/** The bag holds product choices only; prices are always asked from the API. */
const STORAGE_KEY = "crunchicks_bag_v1";

function isSavedItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<CartItem>;
  return (
    typeof item.id === "string" &&
    typeof item.menuItemId === "string" &&
    typeof item.name === "string" &&
    typeof item.unitPrice === "number" &&
    Number.isInteger(item.quantity) &&
    typeof item.configuration?.variantId === "string" &&
    Array.isArray(item.configuration.selections)
  );
}

export function loadSavedItems(): CartItem[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter(isSavedItem) : [];
  } catch {
    return [];
  }
}

export function saveItems(items: CartItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage can be full or blocked; the bag then lasts for this visit.
  }
}
