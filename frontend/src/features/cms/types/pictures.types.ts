/** Wire types for `backend/app/features/picture_maker/router.py`. */

import type { IngredientKind } from "@/src/features/food-art/ingredientArt";

/** A finished dish, or one ingredient of that kind. */
export type PictureSubject = "dish" | IngredientKind;

export type PictureRequest = {
  subject: PictureSubject;
  name: string;
  /** What is in the dish. */
  description?: string;
  /** A note from staff. */
  details?: string;
  /** A picture to stay true to, as base64; see `prepareGuide`. */
  guide?: string | null;
  /** Better and slower; uses more of the allowance. */
  best?: boolean;
};

export type MadePicture = { image: string; contentType: string; leftToday: number };

export type PictureStatus = {
  /** False where the picture service cannot be reached, such as on a local computer. */
  ready: boolean;
  leftToday: number;
};
