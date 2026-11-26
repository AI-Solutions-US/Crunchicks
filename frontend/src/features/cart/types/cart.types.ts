export type FulfillmentMode = "pickup" | "delivery";

export type CartItem = {
  id: string;
  menuItemId: string;
  name: string;
  description: string;
  unitPrice: number;
  quantity: number;
  art: string;
  customizationLines?: string[];
  selections?: Record<string, string[]>;
  addOns?: Record<string, number>;
};

export type CartTotals = {
  subtotal: number;
  tax: number;
  deliveryFee: number;
  total: number;
};
