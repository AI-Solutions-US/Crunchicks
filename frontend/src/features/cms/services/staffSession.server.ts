import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { apiRequest, type ApiRequestOptions } from "@/src/lib/api/client";
import { isApiError } from "@/src/lib/api/errors";
import type { StaffUser } from "../types/staff.types";

const SESSION_COOKIE = "crunchicks_cms_session";

/**
 * Server-side API request as the signed-in staff member. The API authorizes
 * every call itself; an expired session sends the visitor to sign in.
 */
export async function staffRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/cms/login");

  let response: T;
  try {
    response = await apiRequest<T>(path, {
      ...options,
      headers: { ...options.headers, Cookie: `${SESSION_COOKIE}=${token}` },
    });
  } catch (error) {
    if (isApiError(error) && error.status === 401) redirect("/cms/login");
    throw error;
  }
  return response;
}

/** The signed-in staff member, or a redirect to the sign-in page. */
export const requireStaff = cache(() =>
  staffRequest<StaffUser>("/api/v1/cms/session"),
);
