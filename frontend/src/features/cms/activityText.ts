import type { ActivityItem } from "./types/operations.types";

const actions: Record<string, string> = {
  "catalog.imported": "Imported a file",
  "catalog.restored": "Restored an earlier menu",
  "choice_list.created": "Added a shared list",
  "choice_list.updated": "Changed a shared list",
  "choice_list.removed": "Removed a shared list",
  "choices.linked": "Linked choices to ingredients",
  "ingredient.added": "Added an ingredient",
  "ingredient.photo_approved": "Approved an ingredient photo",
  "ingredient.photo_removed": "Removed an ingredient photo",
  "ingredient.photo_uploaded": "Uploaded an ingredient photo",
  "ingredient.removed": "Removed an ingredient",
  "ingredient.updated": "Edited an ingredient",
  "ingredients.set_up": "Filled the Food Studio",
  "recipe.updated": "Changed the ingredients of a product",
  "picture.requested": "Made a picture with AI",
  "photo.added": "Added a photo",
  "photo.described": "Changed a photo description",
  "photo.removed": "Removed a photo",
  "photo.replaced": "Replaced a photo",
  "prices.changed": "Changed prices",
  "product.created": "Added a product",
  "product.updated": "Edited a product",
  "product.status_changed": "Showed or hid a product",
  "product.options_updated": "Changed product choices",
  "restaurant.created": "Added a restaurant",
  "restaurant.updated": "Edited a restaurant",
  "restaurant.ordering_changed": "Changed ordering settings",
  "reward.created": "Added a reward",
  "reward.updated": "Changed a reward",
  "reward.reordered": "Put rewards in another order",
  "reward_points.adjusted": "Changed a customer's points",
  "reward_program.updated": "Changed the rewards settings",
  "staff.created": "Added a staff account",
  "staff.updated": "Changed a staff account",
  "staff.password_reset": "Reset a password",
  "staff.password_changed": "Changed their own password",
  "staff.signed_in": "Signed in",
};

export function actionText(action: string): string {
  return actions[action] ?? action;
}

function label(key: string): string {
  const words = key.replace(/Id$/, "").replace(/_/g, " ").replace(/([A-Z])/g, " $1").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function show(value: unknown): string {
  if (value === null || value === undefined || value === "") return "none";
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (Array.isArray(value)) return value.length === 0 ? "none" : value.map(show).join(", ");
  if (isRecord(value)) return Object.entries(value).map(([key, item]) => `${label(key)} ${show(item)}`).join(", ");
  return String(value);
}

/** One line per recorded change, for example "Status: active → hidden". */
export function changeLines({ summary }: ActivityItem): string[] {
  return Object.entries(summary)
    .filter(([, value]) => !(Array.isArray(value) && value.length === 0) && value !== null)
    .flatMap(([key, value]) => {
      if (isRecord(value) && "from" in value && "to" in value) {
        return [`${label(key)}: ${show(value.from)} → ${show(value.to)}`];
      }
      if (Array.isArray(value) && value.some(isRecord)) return value.map(show);
      return [`${label(key)}: ${show(value)}`];
    });
}
