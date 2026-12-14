import { mockService } from "@/src/lib/api/dataSource";
import { initialCartItems } from "../data/mockCart";
import type { CartItem } from "../types/cart.types";

export async function getCart(): Promise<CartItem[]> {
  return mockService("cart.getCart", () =>
    initialCartItems.map((item) => ({ ...item })),
  );
}
