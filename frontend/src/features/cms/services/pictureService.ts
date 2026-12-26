import { apiRequest } from "@/src/lib/api/client";
import type { MadePicture, PictureRequest, PictureStatus } from "../types/pictures.types";

/** Admin-only. The API writes the instructions, keeps the key, and counts the pictures. */

const picturesPath = "/api/v1/cms/pictures";

/** The better quality can take most of a minute. */
const MAKE_TIMEOUT_MS = 120_000;

export function getPictureStatus(): Promise<PictureStatus> {
  return apiRequest(picturesPath);
}

export function requestPicture(body: PictureRequest): Promise<MadePicture> {
  return apiRequest(picturesPath, { method: "POST", body, timeoutMs: MAKE_TIMEOUT_MS });
}
