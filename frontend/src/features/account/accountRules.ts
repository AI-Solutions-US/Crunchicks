import { isApiError } from "@/src/lib/api/errors";

/** Shown next to fields; the backend enforces its own limits. */
export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_LENGTH = 128;

const fieldMessages: Record<string, string> = {
  "body.email": "Enter a valid email address.",
  "body.phone": "Enter a 10-digit US phone number.",
  "body.password": `Use at least ${MIN_PASSWORD_LENGTH} characters for the password.`,
  "body.newPassword": `Use at least ${MIN_PASSWORD_LENGTH} characters for the password.`,
  "body.firstName": "Enter your first name.",
  "body.lastName": "Enter your last name.",
};

export function accountErrorText(cause: unknown): string {
  if (isApiError(cause)) {
    if (cause.status === 422) {
      const message = fieldMessages[cause.details[0]?.field ?? ""];
      if (message) return message;
    } else if ([401, 409, 429].includes(cause.status ?? 0)) {
      return cause.message;
    }
  }
  return "Something went wrong. Please try again.";
}
