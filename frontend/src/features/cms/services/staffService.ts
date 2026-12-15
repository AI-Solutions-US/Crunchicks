import { apiRequest } from "@/src/lib/api/client";
import type { StaffUser } from "../types/staff.types";

/** Browser-side CMS session calls. The session lives in an HttpOnly cookie. */

const SESSION_PATH = "/api/v1/cms/session";

export function signIn(email: string, password: string): Promise<StaffUser> {
  return apiRequest<StaffUser>(SESSION_PATH, {
    method: "POST",
    body: { email, password },
  });
}

export function signOut(): Promise<void> {
  return apiRequest<void>(SESSION_PATH, { method: "DELETE" });
}

export function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  return apiRequest<void>(`${SESSION_PATH}/password`, {
    method: "PUT",
    body: { currentPassword, newPassword },
  });
}
