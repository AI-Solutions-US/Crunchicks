"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { changeText, entryText, pointsText } from "../pointsText";
import { getPointsBalance, getPointsHistory } from "../services/rewardsService";
import type { PointsBalance, PointsEntry } from "../types/rewards.types";

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(new Date(iso));
}

/** The customer's points and how they changed. Hidden while there is no program and no history. */
export function AccountRewards() {
  const [balance, setBalance] = useState<PointsBalance | null>(null);
  const [entries, setEntries] = useState<PointsEntry[]>([]);
  const [nextBefore, setNextBefore] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    Promise.all([getPointsBalance(), getPointsHistory()])
      .then(([points, page]) => {
        if (!current) return;
        setBalance(points);
        setEntries(page.items);
        setNextBefore(page.nextBefore);
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, []);

  async function loadMore() {
    try {
      const page = await getPointsHistory(nextBefore ?? undefined);
      setEntries((shown) => [...shown, ...page.items]);
      setNextBefore(page.nextBefore);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  if (!balance && !failed) return null;
  if (balance && !balance.enabled && entries.length === 0) return null;

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-xl font-bold text-primary">Your points</h2>
        {balance?.enabled ? <Link href="/rewards" className="text-sm font-bold text-brand underline">See rewards</Link> : null}
      </div>
      {balance ? (
        <>
          <p className="mt-3 text-3xl font-bold text-primary">{pointsText(balance.points)}</p>
          {balance.expiresAt ? (
            <p className="mt-1 text-sm text-secondary">
              Use them by {formatDate(balance.expiresAt)}. Each completed order gives you more time.
            </p>
          ) : null}
          {entries.length === 0 ? (
            <p className="mt-3 text-sm text-secondary">You get points when an order is completed.</p>
          ) : (
            <ul className="mt-4 divide-y divide-border border-t border-border">
              {entries.map((entry) => (
                <li key={entry.id} className="flex justify-between gap-4 py-3 text-sm">
                  <span>
                    {entry.orderId ? (
                      <Link href={`/orders/${entry.orderId}`} className="block font-bold hover:text-brand">{entryText(entry)}</Link>
                    ) : (
                      <span className="block font-bold">{entryText(entry)}</span>
                    )}
                    <span className="text-secondary">{formatDate(entry.createdAt)}</span>
                  </span>
                  <span className="font-bold tabular-nums">{changeText(entry.points)}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}
      {failed ? <p role="alert" className="mt-3 text-sm text-error">Your points could not be loaded.</p> : null}
      {nextBefore !== null ? (
        <Button variant="secondary" className="mt-3" onClick={loadMore}>Show older points</Button>
      ) : null}
    </Card>
  );
}
