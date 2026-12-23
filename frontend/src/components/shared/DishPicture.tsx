import type { ComponentProps } from "react";
import type { Photo } from "@/src/lib/photo";
import { FoodIllustration } from "./FoodIllustration";
import { PhotoImage } from "./PhotoImage";

type DishPictureProps = ComponentProps<typeof FoodIllustration> & {
  photo?: Photo;
  /** How wide the picture is shown; see `PhotoImage`. */
  sizes: string;
  fit?: ComponentProps<typeof PhotoImage>["fit"];
};

/**
 * The photo of a dish or, without one, its illustration. Both fill the same
 * box, so nothing moves while a photo loads. Decorative: the name is beside it.
 */
export function DishPicture({ photo, sizes, fit, ...illustration }: DishPictureProps) {
  if (!photo) return <FoodIllustration {...illustration} />;
  return (
    <div className={`relative overflow-hidden ${illustration.className ?? ""}`}>
      <PhotoImage
        files={photo.files}
        sizes={sizes}
        fit={fit}
        eager={illustration.eager}
        className="absolute inset-0 h-full w-full"
        fallback={<FoodIllustration {...illustration} className="h-full w-full" />}
      />
    </div>
  );
}
