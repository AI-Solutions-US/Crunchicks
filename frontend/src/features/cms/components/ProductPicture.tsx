import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { PhotoImage } from "@/src/components/shared/PhotoImage";
import { DEFAULT_DISH, dishFor } from "@/src/features/food-art/dishFor";
import type { CmsPhoto } from "../types/photos.types";

/** A product as customers see it: its photo or, without one, the drawing. Decorative. */
export function ProductPicture({
  name,
  photo,
  className = "",
}: {
  name: string;
  photo: CmsPhoto | null;
  className?: string;
}) {
  const drawing = <FoodIllustration variant={dishFor(name) ?? DEFAULT_DISH} className="h-full w-full" />;
  return (
    <span className={`block overflow-hidden ${className}`}>
      {photo ? <PhotoImage files={photo.files} sizes="14rem" className="h-full w-full" fallback={drawing} /> : drawing}
    </span>
  );
}
