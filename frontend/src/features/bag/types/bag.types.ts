import type { CartItem } from "@/src/features/cart/types/cart.types";

export type BagLine = CartItem;

export type PickupTime = {
  id: string;
  label: string;
};

export type BagAddOn = {
  id: string;
  label: string;
  calories: number;
  priceDelta: number;
  art: string;
};

export type BagState = {
  lines: BagLine[];
  pickupTime: string;
  includeUtensils: boolean;
  email: string;
};
