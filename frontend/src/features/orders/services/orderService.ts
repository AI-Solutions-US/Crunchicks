import { apiRequest } from "@/src/lib/api/client";
import type { Order, PlaceOrderInput, Quote, QuoteInput } from "../types/order.types";

export function getQuote(input: QuoteInput, signal?: AbortSignal): Promise<Quote> {
  return apiRequest<Quote>("/api/v1/orders/quote", { method: "POST", body: input, signal });
}

/** Safe to repeat with the same `idempotencyKey`: the order is created once. */
export function placeOrder(input: PlaceOrderInput): Promise<Order> {
  return apiRequest<Order>("/api/v1/orders", { method: "POST", body: input });
}

/** `cookie` identifies the customer when a server page asks. */
export function getOrder(orderId: string, cookie?: string): Promise<Order> {
  return apiRequest<Order>(`/api/v1/orders/${encodeURIComponent(orderId)}`, {
    headers: cookie ? { Cookie: cookie } : undefined,
  });
}

export function getMyOrders(
  before?: number,
): Promise<{ items: Order[]; nextBefore: number | null }> {
  return apiRequest("/api/v1/account/orders", { query: { before } });
}
