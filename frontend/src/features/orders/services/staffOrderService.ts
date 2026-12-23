import { apiRequest } from "@/src/lib/api/client";
import type {
  OrderingSettings,
  OrderStatus,
  RestaurantOrdering,
  StaffOrder,
} from "../types/order.types";

/** Browser-side CMS calls; the API checks the staff session and role. */

function restaurantPath(restaurantId: string) {
  return `/api/v1/cms/restaurants/${encodeURIComponent(restaurantId)}`;
}

export function restaurantOrdersPath(restaurantId: string) {
  return `${restaurantPath(restaurantId)}/orders`;
}

export function getRestaurantOrders(
  restaurantId: string,
  active: boolean,
): Promise<{ items: StaffOrder[] }> {
  return apiRequest(restaurantOrdersPath(restaurantId), { query: { active } });
}

export function changeOrderStatus(order: StaffOrder, status: OrderStatus): Promise<StaffOrder> {
  return apiRequest(`/api/v1/cms/orders/${encodeURIComponent(order.id)}/status`, {
    method: "PUT",
    body: { current: order.status, status },
  });
}

export function orderingSettingsPath(restaurantId: string) {
  return `${restaurantPath(restaurantId)}/ordering`;
}

export function saveOrderingSettings(
  restaurantId: string,
  settings: OrderingSettings,
): Promise<RestaurantOrdering> {
  return apiRequest(orderingSettingsPath(restaurantId), { method: "PUT", body: settings });
}
