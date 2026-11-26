import { initialCartItems } from "../data/mockCart";
import type { CartItem } from "../types/cart.types";

export async function getCart(): Promise<CartItem[]> {
  return initialCartItems.map((item) => ({ ...item }));
}
