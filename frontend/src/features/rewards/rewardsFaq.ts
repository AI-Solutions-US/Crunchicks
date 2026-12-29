import type { PublicRewards, RewardsFaq } from "./types/rewards.types";

function count(number: number, one: string, many: string) {
  return `${number} ${number === 1 ? one : many}`;
}

/** Questions about the program, answered from its settings. */
export function rewardsFaq(program: Omit<PublicRewards, "items">): RewardsFaq[] {
  const points = count(program.pointsPerDollar, "point", "points");
  return [
    {
      category: "General",
      question: "Can I earn points now?",
      answer: program.earning
        ? "Yes, with orders you place while signed in. You will be able to use your points soon."
        : "Not yet. Create an account now, so you are ready when points start.",
    },
    {
      category: "General",
      question: "Do I need an account?",
      answer: "Yes. Orders placed as a guest do not earn points, and points cannot be added to them later.",
    },
    {
      category: "Earning",
      question: "How do I earn points?",
      answer: `You earn ${points} for every $1 you spend on food, before tax. Points are added when your order is completed.`,
    },
    {
      category: "Earning",
      question: "Is there a daily limit?",
      answer: `Up to ${count(program.earningOrdersPerDay, "order", "orders")} a day can earn points.`,
    },
    {
      category: "Point Balances",
      question: "Do my points expire?",
      answer: `Your points expire ${count(program.expiryDays, "day", "days")} after your last completed order. Each new completed order starts the count again.`,
    },
    {
      category: "Redemptions",
      question: "How many rewards can I use in one order?",
      answer: `You will be able to use ${count(program.rewardsPerOrder, "reward", "rewards")} per order.`,
    },
    {
      category: "Redemptions",
      question: "Will extras on a reward be free?",
      answer: "No. You will pay for extras that cost more, such as an added topping.",
    },
  ];
}
