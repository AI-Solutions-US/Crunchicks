"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { formatAmount, formatDateTime, orderStatusLabels } from "../orderFormat";
import { getMyOrders } from "../services/orderService";
import type { Order } from "../types/order.types";

export function OrderHistory() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [nextBefore, setNextBefore] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    getMyOrders()
      .then((page) => {
        if (!current) return;
        setOrders(page.items);
        setNextBefore(page.nextBefore);
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, []);

  async function loadMore() {
    try {
      const page = await getMyOrders(nextBefore ?? undefined);
      setOrders((shown) => [...(shown ?? []), ...page.items]);
      setNextBefore(page.nextBefore);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-xl font-bold text-primary">Your orders</h2>
      {orders?.length === 0 ? <p className="mt-3 text-sm text-secondary">No orders yet.</p> : null}
      {!orders && !failed ? <p className="mt-3 text-sm text-secondary">Loading…</p> : null}
      <ul className="mt-2 divide-y divide-border">
        {orders?.map((order) => (
          <li key={order.id}>
            <Link href={`/orders/${order.id}`} className="flex justify-between gap-4 py-3 text-sm hover:text-brand">
              <span>
                <span className="block font-bold">
                  {order.number} · {order.restaurantName}
                </span>
                <span className="text-secondary">
                  {formatDateTime(order.createdAt, order.timezone)} · {orderStatusLabels[order.status]}
                </span>
              </span>
              <span className="font-bold">{formatAmount(order.total, order.currency)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {failed ? <p role="alert" className="mt-3 text-sm text-error">Your orders could not be loaded.</p> : null}
      {nextBefore !== null ? (
        <Button variant="secondary" className="mt-3" onClick={loadMore}>Show older orders</Button>
      ) : null}
    </Card>
  );
}
