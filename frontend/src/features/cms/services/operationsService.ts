import { apiRequest } from "@/src/lib/api/client";
import type {
  ActivityPage,
  MenuVersionList,
  StaffAccount,
  StaffInput,
  StaffPassword,
} from "../types/operations.types";

/** Admin-only calls. The API checks the session and role on every one. */

export const staffPath = "/api/v1/cms/staff";
export const activityPath = "/api/v1/cms/activity";
export const menuVersionsPath = "/api/v1/cms/menu-versions";

function accountPath(id: string) {
  return `${staffPath}/${encodeURIComponent(id)}`;
}

export function createStaff(input: StaffInput): Promise<StaffPassword> {
  return apiRequest(staffPath, { method: "POST", body: input });
}

export function updateStaff(account: StaffAccount): Promise<StaffAccount> {
  const { displayName, role, status, updatedAt } = account;
  return apiRequest(accountPath(account.id), {
    method: "PUT",
    body: { displayName, role, status, updatedAt },
  });
}

export function resetStaffPassword(id: string): Promise<StaffPassword> {
  return apiRequest(`${accountPath(id)}/password-reset`, { method: "POST" });
}

export function getActivity(before: string | null, signIns: boolean): Promise<ActivityPage> {
  return apiRequest(activityPath, { query: { before: before ?? undefined, signIns } });
}

export function restoreMenuVersion(id: string, currentReleaseId: string): Promise<MenuVersionList> {
  return apiRequest(`${menuVersionsPath}/${encodeURIComponent(id)}/restore`, {
    method: "POST",
    body: { currentReleaseId },
  });
}
