import { apiRequest } from "@/src/lib/api/client";
import type { DishStyle } from "@/src/features/food-art/ingredientArt";
import type {
  FoodStudio,
  Ingredient,
  IngredientInput,
  OptionLink,
  Recipe,
  RecipePart,
  StudioSetup,
} from "../types/foodStudio.types";

/** Admin-only changes to ingredients, recipes, and linked choices. */

export const foodStudioPath = "/api/v1/cms/food-studio";

/** Up to 4 MB on a slow phone connection. */
const UPLOAD_TIMEOUT_MS = 60_000;

function ingredientPath(id: string) {
  return `${foodStudioPath}/ingredients/${encodeURIComponent(id)}`;
}

export function setUpStudio(body: StudioSetup): Promise<FoodStudio> {
  return apiRequest(`${foodStudioPath}/setup`, { method: "POST", body });
}

export function addIngredient(body: IngredientInput): Promise<Ingredient> {
  return apiRequest(`${foodStudioPath}/ingredients`, { method: "POST", body });
}

export function saveIngredient(ingredient: Ingredient, input: IngredientInput): Promise<Ingredient> {
  return apiRequest(ingredientPath(ingredient.id), {
    method: "PATCH",
    body: { ...input, updatedAt: ingredient.updatedAt },
  });
}

export function removeIngredient({ id, updatedAt }: Ingredient): Promise<void> {
  return apiRequest(ingredientPath(id), { method: "DELETE", query: { updatedAt } });
}

export function uploadIngredientPhoto(id: string, files: string[], replaces: string | null): Promise<Ingredient> {
  return apiRequest(`${ingredientPath(id)}/photo`, {
    method: "PUT",
    body: { files, replaces },
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });
}

export function approveIngredientPhoto(id: string, photoId: string): Promise<Ingredient> {
  return apiRequest(`${ingredientPath(id)}/photo/approve`, { method: "POST", body: { photoId } });
}

export function removeIngredientPhoto(id: string, photoId: string): Promise<Ingredient> {
  return apiRequest(`${ingredientPath(id)}/photo`, { method: "DELETE", query: { photoId } });
}

export function saveRecipe(
  productId: string,
  style: DishStyle | null,
  parts: RecipePart[],
  replaces: string | null,
): Promise<Recipe> {
  return apiRequest(`${foodStudioPath}/recipes/${encodeURIComponent(productId)}`, {
    method: "PUT",
    body: { style, parts, replaces },
  });
}

export function linkOptions(
  links: { optionName: string; ingredientId: string | null }[],
): Promise<{ links: OptionLink[] }> {
  return apiRequest(`${foodStudioPath}/option-links`, { method: "PUT", body: { links } });
}
