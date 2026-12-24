import type { StaffRole, StaffUser } from "./staff.types";

export type StaffStatus = "active" | "disabled";

export type StaffAccount = StaffUser & {
  status: StaffStatus;
  updatedAt: string;
  lastSignedInAt: string | null;
};

export type StaffInput = { email: string; displayName: string; role: StaffRole };

/** A new password. The API returns it once and stores only its hash. */
export type StaffPassword = { account: StaffAccount; password: string };

export type ActivityItem = {
  id: string;
  occurredAt: string;
  actorName: string | null;
  action: string;
  resourceType: string | null;
  resourceId: string | null;
  resourceName: string | null;
  summary: Record<string, unknown>;
};

export type ActivityPage = { items: ActivityItem[]; nextBefore: string | null };

export type MenuVersion = {
  id: string;
  version: number;
  current: boolean;
  createdAt: string;
  products: number;
  restaurantsWithoutPrices: string[];
};

export type MenuVersionList = { items: MenuVersion[] };
