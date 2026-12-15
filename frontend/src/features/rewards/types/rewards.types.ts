export type RewardsAccount = {
  name: string;
  /** `null` while no points service exists (API mode). */
  points: number | null;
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
