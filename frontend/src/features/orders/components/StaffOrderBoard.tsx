"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { isApiError } from "@/src/lib/api/errors";
import { changeOrderStatus, getRestaurantOrders } from "../services/staffOrderService";
import type { OrderStatus, StaffOrder } from "../types/order.types";
import { useNewOrderAlert } from "../hooks/useNewOrderAlert";
import { OrderTicket } from "./OrderTicket";

const POLL_MS = 15_000;

const columns: { status: OrderStatus; title: string }[] = [
  { status: "received", title: "New" },
  { status: "preparing", title: "Preparing" },
  { status: "ready", title: "Ready" },
];

export function StaffOrderBoard({ restaurantId }: { restaurantId: string }) {
  const [active, setActive] = useState(true);
  const [orders, setOrders] = useState<StaffOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Set with each update, so due times move on without a second timer.
  const [now, setNow] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const { items } = await getRestaurantOrders(restaurantId, active);
      return { items, error: null, at: Date.now() };
    } catch (cause) {
      const ended = isApiError(cause) && cause.status === 401;
      return {
        items: null,
        at: Date.now(),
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
        setNow(next.at);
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
    setNow(next.at);
    if (next.items) setOrders(next.items);
    setError(problem ?? next.error);
    setPendingId(null);
  }

  const byDueTime = [...(orders ?? [])].sort((a, b) => a.readyAt.localeCompare(b.readyAt));
  const ticket = (order: StaffOrder) => (
    <OrderTicket key={order.id} order={order} now={now} disabled={pendingId !== null} onMove={(status) => move(order, status)} />
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Which orders" className="flex rounded-lg border border-border bg-surface p-1">
          {[true, false].map((value) => (
            <button
              key={String(value)}
              type="button"
              aria-pressed={active === value}
              onClick={() => {
                if (active === value) return;
                setOrders(null);
                setActive(value);
              }}
              className={`min-h-11 rounded-md px-4 text-sm lg:min-h-9 ${active === value ? "bg-white font-bold text-primary shadow-sm" : "font-medium text-secondary hover:text-primary"}`}
            >
              {value ? "Open orders" : "Finished"}
            </button>
          ))}
        </div>
        <Button variant="secondary" aria-pressed={alert.enabled} onClick={alert.toggle} className="sm:ml-auto">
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
        <Card className="p-6 text-sm text-secondary">
          {active ? "No open orders. New ones appear here by themselves." : "No finished orders."}
        </Card>
      ) : null}
      {!orders && !error ? <Card className="p-6 text-sm text-secondary">Loading…</Card> : null}
      {orders && orders.length > 0 ? (
        active ? (
          <div className="grid items-start gap-6 md:grid-cols-3 md:gap-4">
            {columns.map(({ status, title }) => {
              const items = byDueTime.filter((order) => order.status === status);
              return (
                <section key={status} aria-labelledby={`orders-${status}`} className="min-w-0">
                  <h2 id={`orders-${status}`} className="mb-3 flex justify-between text-sm font-bold text-primary">
                    {title}
                    <span className="tabular-nums text-secondary">{items.length}</span>
                  </h2>
                  <div className="space-y-3">
                    {items.length > 0 ? items.map(ticket) : <p className="text-sm text-secondary">None</p>}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">{orders.map(ticket)}</div>
        )
      ) : null}
    </div>
  );
}
