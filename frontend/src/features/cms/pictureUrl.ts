import { dishIdOf } from "@/src/features/food-art/dishFor";
import { hasDishPhoto } from "@/src/features/food-art/dishPhotos";
import { foodSrc } from "@/src/features/food-art/foodFile";
import { environment } from "@/src/lib/config/environment";
import type { PhotoFile } from "@/src/lib/photo";

/** Address of a photo customers see now: the uploaded one, or one from the menu boards. Drawings do not count. */
export function pictureUrl(files: PhotoFile[] | undefined, drawing?: string | null): string | undefined {
  const file = files?.find(({ width }) => width >= 512) ?? files?.at(-1);
  if (file) return `${(environment.apiBaseUrl ?? "").replace(/\/+$/, "")}${file.url}`;
  const dish = drawing ? dishIdOf(drawing) : undefined;
  return dish && hasDishPhoto(dish) ? foodSrc(`dishes/${dish}`) : undefined;
}
