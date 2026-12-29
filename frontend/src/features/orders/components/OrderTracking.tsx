import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Card } from "@/src/components/ui/Card";
import { OrderTimeline } from "@/src/features/tracking/components/OrderTimeline";
import type { OrderStep } from "@/src/features/tracking/types/tracking.types";
import { pointsText } from "@/src/features/rewards/pointsText";
import { isApiError } from "@/src/lib/api/errors";
import { formatDateTime, formatTime, isActiveStatus, orderStatusLabels } from "../orderFormat";
import { getOrder } from "../services/orderService";
import type { Order } from "../types/order.types";
import { OrderItems } from "./OrderItems";
import { OrderRefresher } from "./OrderRefresher";
import { TotalRows } from "./TotalRows";

const SESSION_COOKIE = "crunchicks_session";

const steps = ["received", "preparing", "ready", "completed"] as const;

function timeline(order: Order): OrderStep[] {
  const position = steps.findIndex((status) => status === order.status);
  return steps.map((status, index) => {
    const event = order.events.find((item) => item.status === status);
    return {
      status,
      title: orderStatusLabels[status],
      description: event ? formatTime(event.occurredAt, order.timezone) : "",
      completed: index < position || order.status === "completed",
      current: index === position && order.status !== "completed",
    };
  });
}

async function loadOrder(orderId: string): Promise<Order> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  try {
    return await getOrder(orderId, token ? `${SESSION_COOKIE}=${token}` : undefined);
  } catch (error) {
    if (isApiError(error) && error.status === 404) notFound();
    throw error;
  }
}

/** Anyone with the link can open this page, so it shows no contact details.
 * Only the customer who placed the order sees its points. */
export async function OrderTracking({ orderId }: { orderId: string }) {
  const order = await loadOrder(orderId);
  const active = isActiveStatus(order.status);

  return (
    <div className="mx-auto max-w-4xl px-5 py-8">
      {active ? <OrderRefresher /> : null}
      <p className="text-sm font-bold uppercase tracking-[0.12em] text-brand">
        {orderStatusLabels[order.status]}
      </p>
      <h1 className="mt-2 text-3xl font-bold text-primary">Order {order.number}</h1>
      {active ? (
        <p className="mt-2 text-sm text-secondary">
          Say this number when you pick up. Keep this page&apos;s link to check your order later.
        </p>
      ) : null}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card className="h-fit p-6">
          {order.status === "cancelled" ? (
            <p className="font-bold text-error">This order was cancelled by the restaurant.</p>
          ) : (
            <OrderTimeline steps={timeline(order)} />
          )}
        </Card>
        <Card className="p-6">
          <p className="text-sm text-secondary">Pick up at</p>
          <h2 className="mt-1 text-xl font-bold text-primary">{order.restaurantName}</h2>
          <p className="text-sm text-secondary">{order.restaurantAddress}</p>
          {order.status === "cancelled" ? null : (
            <p className="mt-3 text-sm font-bold text-brand">
              {order.isAsap ? "About " : ""}
              {formatDateTime(order.readyAt, order.timezone)}
            </p>
          )}
          <div className="mt-4 border-t border-border"><OrderItems order={order} /></div>
          <div className="border-t border-border pt-3"><TotalRows {...order} /></div>
          {order.rewardPoints !== null && order.status !== "cancelled" ? (
            <p className="mt-4 rounded-lg bg-cream p-3 text-sm font-bold text-primary">
              {order.status === "completed"
                ? `You earned ${pointsText(order.rewardPoints)}.`
                : `You will earn ${pointsText(order.rewardPoints)} when you pick up this order.`}
            </p>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
