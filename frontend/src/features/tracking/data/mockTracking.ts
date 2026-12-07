import type { OrderTracking } from "../types/tracking.types";

export const mockOrderTracking: OrderTracking = {
  orderId: "Crunchicks-1042",
  fulfillment: "Pickup",
  restaurant: "Downtown Crunchicks",
  estimatedTime: "15â€“20 minutes",
  steps: [
    { status: "received", title: "Order received", description: "Your order was sent to the restaurant.", completed: true, current: false },
    { status: "preparing", title: "Being prepared", description: "The kitchen is preparing your order now.", completed: false, current: true },
    { status: "ready", title: "Ready for pickup", description: "We will let you know when it is ready.", completed: false, current: false },
    { status: "completed", title: "Complete", description: "Enjoy your meal!", completed: false, current: false },
  ],
};

