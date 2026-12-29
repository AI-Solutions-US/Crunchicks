/** Wire types for `backend/app/features/orders/schemas.py`. Money is decimal text. */

export type OrderStatus = "received" | "preparing" | "ready" | "completed" | "cancelled";

export type OrderLineInput = {
  productId: string;
  variantId: string;
  quantity: number;
  selections: { groupId: string; optionId: string; quantity: number }[];
};

export type QuoteInput = { restaurantId: string; items: OrderLineInput[] };

export type QuoteLine = {
  name: string | null;
  variantName: string | null;
  options: string[];
  quantity: number;
  unitPrice: string | null;
  lineTotal: string | null;
  issues: { code: string; message: string }[];
};

export type Quote = {
  restaurantId: string;
  timezone: string;
  currency: string;
  valid: boolean;
  /** Same order as the requested items. */
  lines: QuoteLine[];
  subtotal: string;
  tax: string | null;
  total: string | null;
  ordering: {
    state: "open" | "closed" | "unavailable" | "coming_soon";
    message: string;
    asapAt: string | null;
    slots: string[];
  };
  /** What the order would earn; guests need an account to get it. */
  rewardPoints: number | null;
};

export type PlaceOrderInput = QuoteInput & {
  idempotencyKey: string;
  contactName: string;
  contactPhone: string;
  /** `null` means as soon as possible. */
  pickupAt: string | null;
  includeUtensils: boolean;
  expectedTotal: string;
};

export type Order = {
  id: string;
  number: string;
  status: OrderStatus;
  restaurantId: string;
  restaurantName: string;
  restaurantAddress: string;
  timezone: string;
  readyAt: string;
  isAsap: boolean;
  includeUtensils: boolean;
  items: {
    productId: string;
    name: string;
    variantName: string | null;
    options: string[];
    quantity: number;
    unitPrice: string;
    lineTotal: string;
  }[];
  currency: string;
  subtotal: string;
  tax: string;
  total: string;
  createdAt: string;
  events: { status: OrderStatus; occurredAt: string }[];
  /** What it earns when completed; only for the customer who placed it. */
  rewardPoints: number | null;
};

export type StaffOrder = Order & {
  contactName: string;
  contactPhone: string;
  nextStatuses: OrderStatus[];
};

export type OpeningHours = { day: number; open: string; close: string };

export type OrderingSettings = {
  acceptsOrders: boolean;
  taxRatePercent: string;
  prepMinutes: number;
  /** Monday is day 0. A close at or before open means the next day. */
  hours: OpeningHours[];
};

export type RestaurantOrdering = {
  restaurantId: string;
  restaurantName: string;
  timezone: string;
  settings: OrderingSettings | null;
};
