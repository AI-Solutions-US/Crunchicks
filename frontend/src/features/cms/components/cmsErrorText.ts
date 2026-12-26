import { isApiError } from "@/src/lib/api/errors";
import { PhotoError } from "../preparePhoto";

/** A message for a picture that could not be made. */
export function pictureErrorText(cause: unknown): string {
  if (cause instanceof PhotoError) return cause.message;
  if (isApiError(cause)) {
    if (cause.code.startsWith("picture_")) return cause.message;
    if (cause.status !== null && cause.status >= 400 && cause.status < 500) return cmsErrorText(cause);
  }
  return "The picture could not be made. Please try again.";
}

/** A message for a failed CMS save, from the API error. */
export function cmsErrorText(cause: unknown): string {
  if (isApiError(cause)) {
    if (cause.status === 401) return "Your session has ended. Sign in again.";
    if (cause.status === 403) return "Only administrators can make this change.";
    if (cause.code === "edit_conflict") {
      return "Someone else changed this, or a menu import replaced it. Reload the page and try again.";
    }
    if (cause.status === 409 || cause.status === 404) return cause.message;
    if (cause.status === 413 || cause.code.startsWith("media_storage_")) return cause.message;
    if (cause.status === 422) {
      const detail = cause.details[0];
      if (detail) {
        // "body.variants.0.price" names the field; "body" alone is a whole-form rule.
        const name = detail.field?.split(".").filter((part) => part !== "body" && !/^\d+$/.test(part)).pop();
        return `${name ? `${name}: ` : ""}${detail.message.replace(/^Value error, /, "")}`;
      }
      return cause.message;
    }
  }
  return "Unable to save. Please try again.";
}
