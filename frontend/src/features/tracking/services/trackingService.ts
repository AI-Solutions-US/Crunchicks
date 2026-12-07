import { mockOrderTracking } from "../data/mockTracking";

export async function getOrderTracking(orderId: string) {
  return { ...mockOrderTracking, orderId };
}
