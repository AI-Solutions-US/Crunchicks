import { apiRequest } from "@/src/lib/api/client";
import type { CustomerPoints, Reward, RewardInput, RewardProgram, RewardProgramInput } from "../types/rewards.types";

/** Admin-only rewards settings and list. */

export const cmsRewardsPath = "/api/v1/cms/rewards";

export function saveRewardProgram(program: RewardProgram, input: RewardProgramInput): Promise<RewardProgram> {
  return apiRequest(`${cmsRewardsPath}/program`, { method: "PUT", body: { ...input, updatedAt: program.updatedAt } });
}

export function addReward(input: RewardInput): Promise<Reward> {
  return apiRequest(cmsRewardsPath, { method: "POST", body: input });
}

export function saveReward({ id, updatedAt }: Reward, input: RewardInput): Promise<Reward> {
  return apiRequest(`${cmsRewardsPath}/${encodeURIComponent(id)}`, { method: "PUT", body: { ...input, updatedAt } });
}

/** `ids` is every reward, in order. */
export function reorderRewards(ids: string[]): Promise<void> {
  return apiRequest(`${cmsRewardsPath}/order`, { method: "PUT", body: { ids } });
}

export function findCustomerPoints(email: string): Promise<CustomerPoints> {
  return apiRequest(`${cmsRewardsPath}/accounts/find`, { method: "POST", body: { email } });
}

/** Points below zero are removed. Fails when the balance is not what the page shows. */
export function adjustPoints(customer: CustomerPoints, points: number, reason: string): Promise<CustomerPoints> {
  return apiRequest(`${cmsRewardsPath}/accounts/${encodeURIComponent(customer.customerId)}/adjustments`, {
    method: "POST",
    body: { points, reason, expectedBalance: customer.balance.points },
  });
}
