import type { PointsBalance, PointsEntry } from "@/src/features/rewards/types/rewards.types";

/** Wire types for `/cms/rewards` in `backend/app/features/rewards/router.py`. */

export type RewardProgramInput = {
  enabled: boolean;
  pointsPerDollar: number;
  expiryDays: number;
  rewardsPerOrder: number;
  earningOrdersPerDay: number;
};

export type RewardProgram = RewardProgramInput & { updatedAt: string };

/** A size of a product that customers get for points. */
export type RewardInput = { productId: string; variantId: string; points: number; published: boolean };

export type Reward = RewardInput & { id: string; updatedAt: string };

export type RewardsOverview = {
  program: RewardProgram;
  /** Fewest points first. */
  items: Reward[];
  /** Lowest price of each size on the menu, at any restaurant. */
  prices: { productId: string; variantId: string; amount: string }[];
};

export type CustomerPoints = {
  customerId: string;
  name: string;
  email: string;
  balance: PointsBalance;
  /** The newest 50. */
  entries: (PointsEntry & { reason: string | null; staffName: string | null })[];
};
