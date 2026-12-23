import type {
  RewardFreebie,
  RewardTier,
  RewardsAccount,
  RewardsFaq,
} from "../types/rewards.types";

export const mockAccount: RewardsAccount = {
  name: "Guest",
  points: 0,
  signedIn: false,
};

export const rewardTiers: RewardTier[] = [
  {
    title: "Free side",
    points: 150,
    description: "Redeem points for a regular side on a future order.",
    art: "fries",
  },
  {
    title: "Free sandwich",
    points: 300,
    description: "Save up for a classic chicken sandwich reward.",
    art: "sandwich",
  },
  {
    title: "Free 2Pc chicken",
    points: 450,
    description: "Trade your points for two pieces of signature chicken.",
    art: "chicken",
  },
];

export const rewardFreebies: RewardFreebie[] = [
  { id: "pie", title: "Cinnamon Apple Pie", points: 0, art: "pie" },
  { id: "drink", title: "Small Drink", points: 0, art: "drink" },
  { id: "fries", title: "Regular Fries", points: 0, art: "fries" },
];

export const rewardsFaqs: RewardsFaq[] = [
  {
    category: "Earning",
    question: "How do I earn points?",
    answer:
      "Earn 10 points for every $1 you spend on eligible orders. Earning has not started yet.",
  },
  {
    category: "Redemptions",
    question: "When can I redeem my points?",
    answer:
      "Redeeming has not started yet.",
  },
  {
    category: "General",
    question: "Is my rewards account real?",
    answer:
      "Not yet. No rewards account is created until the program opens.",
  },
  {
    category: "Point Balances",
    question: "Do rewards expire?",
    answer:
      "The rules will be published when the program opens.",
  },
];
