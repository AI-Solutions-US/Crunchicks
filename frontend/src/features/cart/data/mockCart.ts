import type { CartItem } from "../types/cart.types";

export const initialCartItems: CartItem[] = [
  {
    id: "cart-classic-sandwich",
    menuItemId: "classic-sandwich",
    name: "Classic Chicken Sandwich",
    description: "Crispy chicken with classic toppings.",
    unitPrice: 5.99,
    quantity: 1,
    art: "sandwich",
  },
  {
    id: "cart-fries",
    menuItemId: "fries",
    name: "Cajun Fries",
    description: "Seasoned Cajun fries.",
    unitPrice: 3.49,
    quantity: 1,
    art: "fries",
  },
];
