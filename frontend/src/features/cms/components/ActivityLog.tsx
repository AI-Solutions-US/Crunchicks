"use client";

import { useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { actionText, changeLines } from "../activityText";
import { getActivity } from "../services/operationsService";
import type { ActivityPage } from "../types/operations.types";
import { cmsErrorText } from "./cmsErrorText";
import { LocalTime } from "./LocalTime";

export function ActivityLog({ initial }: { initial: ActivityPage }) {
  const [page, setPage] = useState(initial);
  const [signIns, setSignIns] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function load(before: string | null, withSignIns: boolean) {
    setPending(true);
    setError(null);
    try {
      const next = await getActivity(before, withSignIns);
      setPage((current) => (before ? { ...next, items: [...current.items, ...next.items] } : next));
      setSignIns(withSignIns);
    } catch (cause) {
      setError(cmsErrorText(cause).replace("Unable to save", "Unable to load the activity"));
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-primary">Activity</h2>
        <label className="flex items-center gap-2 text-sm text-primary">
          <input type="checkbox" checked={signIns} disabled={pending} onChange={(event) => void load(null, event.target.checked)} className="h-5 w-5" />
          Show sign-ins
        </label>
      </div>
      {error ? <p role="alert" className="mt-3 text-sm font-bold text-error">{error}</p> : null}
      {page.items.length === 0 ? <p className="mt-4 text-sm text-secondary">Nothing has been changed yet.</p> : null}
      <ul className="mt-4 divide-y divide-border">
        {page.items.map((item) => {
          const lines = changeLines(item);
          const target = item.resourceName ?? (item.resourceType === "staff_user" ? null : item.resourceId);
          return (
            <li key={item.id} className="py-3 text-sm">
              <div className="flex flex-wrap justify-between gap-x-4">
                <p className="font-bold text-primary">{actionText(item.action)}{target ? `: ${target}` : ""}</p>
                <p className="text-secondary"><LocalTime iso={item.occurredAt} /></p>
              </div>
              <p className="text-secondary">{item.actorName ?? "System or removed account"}</p>
              {lines.length > 0 ? (
                <details className="mt-1">
                  <summary className="cursor-pointer font-bold text-brand">Details</summary>
                  <ul className="mt-1 space-y-0.5 break-words text-primary">
                    {lines.map((line, index) => <li key={index}>{line}</li>)}
                  </ul>
                </details>
              ) : null}
            </li>
          );
        })}
      </ul>
      {page.nextBefore ? (
        <Button variant="secondary" disabled={pending} onClick={() => void load(page.nextBefore, signIns)} className="mt-4">
          {pending ? "Loading…" : "Show older"}
        </Button>
      ) : null}
    </Card>
  );
}
