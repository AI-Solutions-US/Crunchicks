import { getApiBaseUrl } from "@/src/lib/config/environment";
import type { CmsPhoto } from "../types/photos.types";

/** A stored photo in the size the browser needs. Decorative: the item is named beside it. */
export function CmsPhotoImage({ photo, sizes, className = "" }: { photo: CmsPhoto; sizes: string; className?: string }) {
  const base = getApiBaseUrl().replace(/\/+$/, "");
  const largest = photo.files[photo.files.length - 1];
  return (
    // The API already serves several sizes.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${base}${photo.files[0].url}`}
      srcSet={photo.files.map((file) => `${base}${file.url} ${file.width}w`).join(", ")}
      sizes={sizes}
      width={largest.width}
      height={largest.height}
      alt=""
      loading="lazy"
      decoding="async"
      className={`object-cover ${className}`}
    />
  );
}
