import { apiRequest } from "@/src/lib/api/client";
import type { PointsBalance, PointsEntry, PublicRewards } from "../types/rewards.types";

/** API mode: the program's rules and rewards. Throws `ApiError` on failure. */
export function getRewards(): Promise<PublicRewards> {
  return apiRequest("/api/v1/rewards");
}

/** The signed-in customer's points. */
export function getPointsBalance(): Promise<PointsBalance> {
  return apiRequest("/api/v1/account/rewards");
}

/** Newest first. */
export function getPointsHistory(before?: number): Promise<{ items: PointsEntry[]; nextBefore: number | null }> {
  return apiRequest("/api/v1/account/rewards/history", { query: { before } });
}
