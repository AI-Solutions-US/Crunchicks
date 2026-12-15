import { apiRequest } from "@/src/lib/api/client";
import type { Customer, ProfileInput, RegisterInput } from "../types/account.types";

/** Browser-side account calls. The session lives in an HttpOnly cookie. */

const ACCOUNT_PATH = "/api/v1/account";
const SIGNED_IN_COOKIE = "crunchicks_signed_in";

/**
 * Whether asking for the account is worthwhile. The cookie is only a hint and
 * proves nothing; it spares guests a request on every page load.
 */
export function mayBeSignedIn(): boolean {
  return document.cookie
    .split("; ")
    .some((entry) => entry.startsWith(`${SIGNED_IN_COOKIE}=`));
}

export function forgetSignedInHint(): void {
  document.cookie = `${SIGNED_IN_COOKIE}=; Path=/; Max-Age=0`;
}

export function getAccount(): Promise<Customer> {
  return apiRequest<Customer>(ACCOUNT_PATH);
}

export function register(input: RegisterInput): Promise<Customer> {
  return apiRequest<Customer>(ACCOUNT_PATH, { method: "POST", body: input });
}

export function signIn(email: string, password: string): Promise<Customer> {
  return apiRequest<Customer>(`${ACCOUNT_PATH}/session`, {
    method: "POST",
    body: { email, password },
  });
}

export function signOut(): Promise<void> {
  return apiRequest<void>(`${ACCOUNT_PATH}/session`, { method: "DELETE" });
}

export function updateProfile(input: ProfileInput): Promise<Customer> {
  return apiRequest<Customer>(ACCOUNT_PATH, { method: "PUT", body: input });
}

export function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  return apiRequest<void>(`${ACCOUNT_PATH}/password`, {
    method: "PUT",
    body: { currentPassword, newPassword },
  });
}
