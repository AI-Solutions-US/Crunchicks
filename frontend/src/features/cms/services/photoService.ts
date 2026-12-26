import { apiRequest } from "@/src/lib/api/client";
import type { CmsPhoto, CmsPhotos, PhotoTargetType } from "../types/photos.types";

/** Admin-only photo changes. The API checks the session, the role, and every file. */

export const photosPath = "/api/v1/cms/photos";

/** Up to 4 MB on a slow phone connection. */
const UPLOAD_TIMEOUT_MS = 60_000;

function photoPath(targetType: PhotoTargetType, targetId: string) {
  return `${photosPath}/${targetType}/${encodeURIComponent(targetId)}`;
}

export function findPhoto(photos: CmsPhotos, targetType: PhotoTargetType, targetId: string) {
  return photos.items.find((photo) => photo.targetType === targetType && photo.targetId === targetId) ?? null;
}

export function savePhoto(
  targetType: PhotoTargetType,
  targetId: string,
  input: { altText: string; replaces: string | null; files: string[]; aiMade: boolean },
): Promise<CmsPhoto> {
  return apiRequest(photoPath(targetType, targetId), {
    method: "PUT",
    body: input,
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });
}

export function describePhoto(photo: CmsPhoto, altText: string): Promise<CmsPhoto> {
  return apiRequest(photoPath(photo.targetType, photo.targetId), {
    method: "PATCH",
    body: { photoId: photo.photoId, altText },
  });
}

export function removePhoto(photo: CmsPhoto): Promise<void> {
  return apiRequest(photoPath(photo.targetType, photo.targetId), {
    method: "DELETE",
    query: { photoId: photo.photoId },
  });
}
