import type { Recommendation } from "../types/recommendation.types";

export const mockRecommendations: Recommendation[] = [
  { id: "recommend-fries", name: "Cajun Fries", description: "Seasoned Cajun fries.", price: 3.49, reason: "Pairs well with your order" },
  { id: "recommend-biscuit", name: "Honey Chicken Biscuit", description: "A sweet and savory chicken biscuit.", price: 4.99, reason: "A popular favorite" },
  { id: "recommend-wings", name: "6Pc Wings", description: "Six pieces of wings.", price: 9.49, reason: "Try something new" },
];
