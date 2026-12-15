import type { OrderStatus } from "./types/order.types";

export const orderStatusLabels: Record<OrderStatus, string> = {
  received: "Order received",
  preparing: "Being prepared",
  ready: "Ready for pickup",
  completed: "Picked up",
  cancelled: "Cancelled",
};

export function isActiveStatus(status: OrderStatus): boolean {
  return status !== "completed" && status !== "cancelled";
}

export function formatAmount(amount: string, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(Number(amount));
}

/** Times are always shown in the restaurant's time zone. */
export function formatTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", { timeStyle: "short", timeZone }).format(new Date(iso));
}

export function formatDateTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(new Date(iso));
}
