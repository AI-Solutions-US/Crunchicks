export type OrderStatus = "received" | "preparing" | "ready" | "completed";

export type OrderStep = {
  status: OrderStatus;
  title: string;
  description: string;
  completed: boolean;
  current: boolean;
};

export type OrderTracking = {
  orderId: string;
  fulfillment: "Pickup" | "Delivery";
  restaurant: string;
  estimatedTime: string;
  steps: OrderStep[];
};
