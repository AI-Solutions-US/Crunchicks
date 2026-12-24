import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { formatAmount, formatDateTime, formatTime, orderStatusLabels } from "../orderFormat";
import type { OrderStatus, StaffOrder } from "../types/order.types";

const actionLabels: Record<OrderStatus, string> = {
  received: "Received",
  preparing: "Start preparing",
  ready: "Mark ready",
  completed: "Picked up",
  cancelled: "Cancel",
};

/** Later orders show their date instead of a long countdown. */
const COUNTDOWN_MINUTES = 90;

function due(order: StaffOrder, now: number): { text: string; time: string | null; late: boolean } {
  if (order.status === "completed" || order.status === "cancelled") {
    return { text: orderStatusLabels[order.status], time: formatDateTime(order.readyAt, order.timezone), late: false };
  }
  const minutes = Math.round((Date.parse(order.readyAt) - now) / 60_000);
  if (Math.abs(minutes) > COUNTDOWN_MINUTES) {
    const late = minutes < 0 && order.status !== "ready";
    return { text: `${late ? "Late, was due" : "Due"} ${formatDateTime(order.readyAt, order.timezone)}`, time: null, late };
  }
  const time = formatTime(order.readyAt, order.timezone);
  if (order.status === "ready") return { text: "Waiting for pickup", time, late: false };
  if (minutes < 0) return { text: `${-minutes} min late`, time, late: true };
  return { text: minutes === 0 ? "Due now" : `Due in ${minutes} min`, time, late: false };
}

/** One order as the kitchen reads it: when, what, then who. */
export function OrderTicket({
  order,
  now,
  disabled,
  onMove,
}: {
  order: StaffOrder;
  now: number;
  disabled: boolean;
  onMove: (status: OrderStatus) => void;
}) {
  const { text, time, late } = due(order, now);

  return (
    <Card role="article" aria-label={`Order ${order.number}`} className="p-4 md:p-3 lg:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className={`text-lg font-bold tabular-nums ${late ? "text-error" : "text-primary"}`}>{text}</p>
        {time ? <p className="text-sm tabular-nums text-secondary">{order.isAsap ? "ASAP, " : ""}{time}</p> : null}
      </div>
      <p className="text-sm tabular-nums text-secondary">Order {order.number}</p>

      <ul className="my-3 space-y-2 border-y border-dashed border-border py-3">
        {order.items.map((item, index) => {
          const details = [item.variantName, ...item.options].filter(Boolean).join(", ");
          return (
            <li key={index} className="grid grid-cols-[2rem_minmax(0,1fr)] text-primary">
              <span className="font-bold tabular-nums">{item.quantity}×</span>
              <span>
                <span className="block font-bold">{item.name}</span>
                {details ? <span className="block text-sm text-secondary">{details}</span> : null}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="flex justify-between gap-3 text-sm">
        <div className="min-w-0">
          <p className="break-words font-bold text-primary">{order.contactName}</p>
          <a href={`tel:${order.contactPhone}`} className="inline-flex min-h-11 items-center tabular-nums text-brand underline underline-offset-4 lg:min-h-6">
            {order.contactPhone}
          </a>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-bold tabular-nums text-primary">{formatAmount(order.total, order.currency)}</p>
          <p className="text-secondary">{order.includeUtensils ? "Add utensils" : "No utensils"}</p>
        </div>
      </div>

      {order.nextStatuses.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {order.nextStatuses.map((status) => (
            <Button
              key={status}
              variant={status === "cancelled" ? "ghost" : "primary"}
              className={status === "cancelled" ? "px-2 text-secondary" : "grow px-2"}
              disabled={disabled}
              onClick={() => onMove(status)}
            >
              {actionLabels[status]}
            </Button>
          ))}
        </div>
      ) : null}
    </Card>
  );
}
