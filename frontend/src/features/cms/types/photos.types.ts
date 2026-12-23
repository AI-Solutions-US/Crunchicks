/** Wire types for `backend/app/features/photos/schemas.py`. */

export type PhotoTargetType = "product" | "category";

export type PhotoFile = { url: string; width: number; height: number };

export type CmsPhoto = {
  targetType: PhotoTargetType;
  targetId: string;
  photoId: string;
  /** What the photo shows, for people who cannot see it. */
  alt: string;
  /** The same photo in several widths, smallest first. */
  files: PhotoFile[];
  updatedAt: string;
};

export type CmsPhotos = {
  /** False until image storage is switched on for the site. */
  storageReady: boolean;
  items: CmsPhoto[];
};
