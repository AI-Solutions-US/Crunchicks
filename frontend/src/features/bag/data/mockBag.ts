import type { BagAddOn, PickupTime } from "../types/bag.types";

export const pickupContext = {
  opensAt: "08:15 AM EST",
  orderAheadMessage: "Order ahead and choose your pickup day and time.",
};

export const pickupTimes: PickupTime[] = [
  { id: "08:30", label: "08:30 AM EST" },
  { id: "08:45", label: "08:45 AM EST" },
  { id: "09:00", label: "09:00 AM EST" },
  { id: "09:15", label: "09:15 AM EST" },
  { id: "09:30", label: "09:30 AM EST" },
];

export const bagAddOns: BagAddOn[] = [
  { id: "dr-pepper", label: "Small Dr Pepper®", calories: 190, priceDelta: 2.49, art: "drink" },
  { id: "apple-pies", label: "2 Cinnamon Apple Pies", calories: 652, priceDelta: 2.58, art: "pie" },
  { id: "cream-cheese-pie", label: "Strawberry Cream Cheese Pie", calories: 300, priceDelta: 2.49, art: "pie" },
  { id: "fanta", label: "Small Fanta® Strawberry", calories: 220, priceDelta: 2.49, art: "drink" },
  { id: "lemonade", label: "Chilled Premium Lemonade", calories: 300, priceDelta: 4.69, art: "drink" },
  { id: "unsweet-tea", label: "Regular Unsweet Tea", calories: 0, priceDelta: 3.09, art: "drink" },
];

export const signupBenefits = [
  "Get a treat with your next order.",
  "Earn more of your favs free.",
  "Check out faster.",
  "Order Ahead.",
];
