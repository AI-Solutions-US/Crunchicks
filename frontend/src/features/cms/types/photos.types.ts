/** Wire types for `backend/app/features/photos/schemas.py`. */

import type { PhotoFile } from "@/src/lib/photo";

export type PhotoTargetType = "product" | "category";

export type CmsPhoto = {
  targetType: PhotoTargetType;
  targetId: string;
  photoId: string;
  /** What the photo shows, for people who cannot see it. */
  alt: string;
  /** The same photo in several widths, smallest first. */
  files: PhotoFile[];
  /** Made with AI, not photographed. */
  aiMade: boolean;
  updatedAt: string;
};

export type CmsPhotos = {
  /** False until image storage is switched on for the site. */
  storageReady: boolean;
  items: CmsPhoto[];
};
