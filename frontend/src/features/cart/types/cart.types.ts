export type FulfillmentMode = "pickup" | "delivery";

/** What the backend needs to validate and price a line. */
export type CartConfiguration = {
  productId: string;
  variantId: string;
  selections: { groupId: string; optionId: string; quantity: number }[];
};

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
  /** Set in API mode. `unitPrice` is then only a preview. */
  configuration?: CartConfiguration;
};

export type CartTotals = {
  subtotal: number;
  tax: number;
  deliveryFee: number;
  total: number;
};
