/** Wire types for `backend/app/features/ingredients/schemas.py`. */

import type { IngredientKind } from "@/src/features/food-art/ingredientArt";
import type { PhotoFile } from "@/src/lib/photo";

export type IngredientPhoto = {
  photoId: string;
  /** Customers see only the approved one. */
  state: "draft" | "approved";
  files: PhotoFile[];
};

export type Ingredient = {
  id: string;
  name: string;
  kind: IngredientKind;
  /** The drawing shown until a photo is approved; see `ingredientArt.ts`. */
  drawing: string | null;
  updatedAt: string;
  photos: IngredientPhoto[];
};

export type IngredientInput = Pick<Ingredient, "name" | "kind" | "drawing">;

export type RecipePart = {
  ingredientId: string;
  /** Shown in the picture; empty uses the ingredient's name. */
  label: string;
  /** In the dish, or served beside it. */
  place: "stack" | "side";
};

export type Recipe = {
  productId: string;
  /** From the bottom to the top. */
  parts: RecipePart[];
  updatedAt: string;
};

/** Choices with the same name share an ingredient, in every product. */
export type OptionLink = { optionName: string; ingredientId: string };

export type FoodStudio = {
  /** False until image storage is switched on for the site. */
  storageReady: boolean;
  ingredients: Ingredient[];
  recipes: Recipe[];
  links: OptionLink[];
};

export type StudioSetup = {
  ingredients: (IngredientInput & { id: string })[];
  recipes: Omit<Recipe, "updatedAt">[];
  links: OptionLink[];
};
