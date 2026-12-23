"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { isApiError } from "@/src/lib/api/errors";
import { formatAmount, formatDateTime, orderStatusLabels } from "../orderFormat";
import { changeOrderStatus, getRestaurantOrders } from "../services/staffOrderService";
import type { OrderStatus, StaffOrder } from "../types/order.types";
import { useNewOrderAlert } from "../hooks/useNewOrderAlert";
import { OrderItems } from "./OrderItems";

const POLL_MS = 15_000;

const actionLabels: Record<OrderStatus, string> = {
  received: "Received",
  preparing: "Start preparing",
  ready: "Mark ready",
  completed: "Picked up",
  cancelled: "Cancel",
};

export function StaffOrderBoard({ restaurantId }: { restaurantId: string }) {
  const [active, setActive] = useState(true);
  const [orders, setOrders] = useState<StaffOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const { items } = await getRestaurantOrders(restaurantId, active);
      return { items, error: null };
    } catch (cause) {
      const ended = isApiError(cause) && cause.status === 401;
      return {
        items: null,
        error: ended
          ? "Your session has ended. Sign in again to see new orders."
          : "Orders could not be updated. This list may be out of date.",
      };
    }
  }, [restaurantId, active]);

  // Finished orders hide new ones, so the alert only runs on the open list.
  const waiting = active ? (orders?.filter((order) => order.status === "received").length ?? 0) : 0;
  const alert = useNewOrderAlert(waiting);

  useEffect(() => {
    let current = true;
    const update = () =>
      load().then((next) => {
        if (!current) return;
        if (next.items) setOrders(next.items);
        setError(next.error);
      });
    void update();
    const timer = setInterval(update, POLL_MS);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [load]);

  async function move(order: StaffOrder, status: OrderStatus) {
    if (status === "cancelled" && !window.confirm(`Cancel order ${order.number}? This cannot be undone.`)) return;
    setPendingId(order.id);
    let problem: string | null = null;
    try {
      await changeOrderStatus(order, status);
    } catch (cause) {
      problem =
        isApiError(cause) && cause.status === 409
          ? `Order ${order.number}: ${cause.message}`
          : `Order ${order.number} could not be updated. Please try again.`;
    }
    const next = await load();
    if (next.items) setOrders(next.items);
    setError(problem ?? next.error);
    setPendingId(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {[true, false].map((value) => (
          <Button
            key={String(value)}
            variant={active === value ? "primary" : "secondary"}
            aria-pressed={active === value}
            onClick={() => {
              setOrders(null);
              setActive(value);
            }}
          >
            {value ? "Open orders" : "Finished"}
          </Button>
        ))}
        <Button variant={alert.enabled ? "secondary" : "primary"} aria-pressed={alert.enabled} onClick={alert.toggle} className="ml-auto">
          {alert.enabled ? "Sound on" : "Turn on sound for new orders"}
        </Button>
      </div>
      {!active ? <p className="text-sm text-secondary">New orders do not sound while you look at finished ones.</p> : null}
      {waiting > 0 ? (
        <p role="status" className="rounded-lg bg-brand px-4 py-3 text-sm font-bold text-white">
          {waiting === 1 ? "1 new order is waiting." : `${waiting} new orders are waiting.`} Start preparing to stop the sound.
        </p>
      ) : null}
      {error ? <p role="alert" className="text-sm font-bold text-error">{error}</p> : null}
      {orders?.length === 0 ? (
        <Card className="p-6 text-sm text-secondary">{active ? "No open orders." : "No finished orders."}</Card>
      ) : null}
      {!orders && !error ? <Card className="p-6 text-sm text-secondary">Loading…</Card> : null}
      <div className="grid gap-4 lg:grid-cols-2">
        {orders?.map((order) => (
          <Card key={order.id} className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-primary">{order.number}</h2>
                <p className="text-sm text-primary">{order.contactName}</p>
                <a href={`tel:${order.contactPhone}`} className="text-sm font-bold text-brand">{order.contactPhone}</a>
              </div>
              <div className="text-right text-sm">
                <p className="font-bold text-brand">{orderStatusLabels[order.status]}</p>
                <p className="text-primary">
                  {order.isAsap ? "ASAP, " : "Pickup "}
                  {formatDateTime(order.readyAt, order.timezone)}
                </p>
              </div>
            </div>
            <div className="mt-3 border-y border-border"><OrderItems order={order} /></div>
            <p className="mt-3 flex justify-between text-sm">
              <span className="text-secondary">{order.includeUtensils ? "Include utensils" : "No utensils"}</span>
              <span className="font-bold text-primary">{formatAmount(order.total, order.currency)}</span>
            </p>
            {order.nextStatuses.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {order.nextStatuses.map((status) => (
                  <Button
                    key={status}
                    variant={status === "cancelled" ? "ghost" : "primary"}
                    disabled={pendingId !== null}
                    onClick={() => move(order, status)}
                  >
                    {actionLabels[status]}
                  </Button>
                ))}
              </div>
            ) : null}
          </Card>
        ))}
      </div>
    </div>
  );
}
