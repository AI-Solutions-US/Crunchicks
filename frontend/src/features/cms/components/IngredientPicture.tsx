import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { PhotoImage } from "@/src/components/shared/PhotoImage";
import { photoOf } from "../foodStudio";
import type { Ingredient } from "../types/foodStudio.types";

/** What customers see: the approved photo, or the drawing. Decorative. */
export function IngredientPicture({
  ingredient,
  className = "",
}: {
  ingredient: Pick<Ingredient, "drawing" | "photos">;
  className?: string;
}) {
  const photo = photoOf(ingredient as Ingredient, "approved");
  const drawing = ingredient.drawing ? (
    <FoodIllustration variant={ingredient.drawing} className="h-full w-full" />
  ) : (
    <span className="grid h-full place-items-center text-center text-xs text-secondary">No picture</span>
  );
  return (
    <span className={`block overflow-hidden rounded-lg bg-surface ${className}`}>
      {photo ? <PhotoImage files={photo.files} sizes="14rem" fit="contain" className="h-full w-full" fallback={drawing} /> : drawing}
    </span>
  );
}
