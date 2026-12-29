import type { ApiMediaRef } from "@/src/features/menu/types/menuApi.types";

export type RewardsAccount = {
  name: string;
  points: number;
  signedIn: boolean;
};

export type RewardTier = {
  title: string;
  points: number;
  description: string;
  art: string;
};

export type RewardFreebie = {
  id: string;
  title: string;
  points: number;
  art: string;
};

export type RewardsFaqCategory =
  | "General"
  | "Earning"
  | "Point Balances"
  | "Redemptions";

export type RewardsFaq = {
  category: RewardsFaqCategory;
  question: string;
  answer: string;
};

/** Wire types for `GET /api/v1/rewards` (`backend/app/features/rewards/router.py`). */
export type PublicReward = {
  id: string;
  points: number;
  productId: string;
  productName: string;
  /** Null when the product has one size only. */
  variantName: string | null;
  mediaRefs: ApiMediaRef[];
};

export type PublicRewards = {
  enabled: boolean;
  /** Whether orders placed now earn points. */
  earning: boolean;
  pointsPerDollar: number;
  expiryDays: number;
  rewardsPerOrder: number;
  earningOrdersPerDay: number;
  /** Fewest points first. */
  items: PublicReward[];
};

export type PointsBalance = {
  enabled: boolean;
  points: number;
  /** When all points expire; null without points and while the program is off. */
  expiresAt: string | null;
};

export type PointsEntry = {
  id: number;
  kind: "earned" | "spent" | "returned" | "refunded" | "expired" | "adjusted";
  /** Below zero when points were taken off. */
  points: number;
  createdAt: string;
  orderId: string | null;
  orderNumber: string | null;
};
