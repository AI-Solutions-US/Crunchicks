import { mockService } from "@/src/lib/api/dataSource";
import { mockOrderTracking } from "../data/mockTracking";

export async function getOrderTracking(orderId: string) {
  return mockService("tracking.getOrderTracking", () => ({
    ...mockOrderTracking,
    orderId,
  }));
}
