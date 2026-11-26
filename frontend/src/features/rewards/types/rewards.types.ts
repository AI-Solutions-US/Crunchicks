export type RewardsAccount = { name: string; points: number; signedIn: boolean };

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
