"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { isApiError } from "@/src/lib/api/errors";
import { saveOrderingSettings } from "../services/staffOrderService";
import type { RestaurantOrdering } from "../types/order.types";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function errorText(cause: unknown): string {
  if (isApiError(cause)) {
    if (cause.status === 401) return "Your session has ended. Sign in again.";
    if (cause.status === 403) return "Only administrators can change these settings.";
    if (cause.status === 422) {
      return cause.details[0]?.message.replace(/^Value error, /, "") ?? cause.message;
    }
  }
  return "Unable to save. Please try again.";
}

export function OrderingSettingsForm({
  ordering,
  canEdit,
}: {
  ordering: RestaurantOrdering;
  canEdit: boolean;
}) {
  const { settings } = ordering;
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setMessage(null);
    setPending(true);
    try {
      await saveOrderingSettings(ordering.restaurantId, {
        acceptsOrders: form.get("acceptsOrders") !== null,
        taxRatePercent: String(form.get("taxRatePercent")).trim(),
        prepMinutes: Number(form.get("prepMinutes")),
        hours: days.flatMap((_, day) =>
          form.get(`day-${day}`) === null
            ? []
            : [{ day, open: String(form.get(`open-${day}`)), close: String(form.get(`close-${day}`)) }],
        ),
      });
      setMessage({ ok: true, text: "Saved." });
    } catch (cause) {
      setMessage({ ok: false, text: errorText(cause) });
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-lg font-bold text-primary">Online ordering</h2>
      <p className="mt-1 text-sm text-secondary">
        {settings ? `Times are local (${ordering.timezone}).` : "Not set up yet. Customers cannot order here until this is saved."}
      </p>
      <form method="post" onSubmit={handleSubmit} className="mt-6">
        <fieldset disabled={!canEdit || pending} className="space-y-6">
          <label className="flex items-center gap-3 text-sm font-bold text-primary">
            <input type="checkbox" name="acceptsOrders" defaultChecked={settings?.acceptsOrders ?? false} className="h-5 w-5" />
            Accept online orders
          </label>
          <div className="grid max-w-lg gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold text-primary">
              Sales tax (%)
              <Input name="taxRatePercent" inputMode="decimal" pattern="\d{1,2}(\.\d{1,4})?" title="A percentage such as 8.875" placeholder="8.875" defaultValue={settings?.taxRatePercent} required className="mt-1.5 font-normal" />
            </label>
            <label className="text-sm font-bold text-primary">
              Preparation time (minutes)
              <Input name="prepMinutes" type="number" min={5} max={180} defaultValue={settings?.prepMinutes ?? 20} required className="mt-1.5 font-normal" />
            </label>
          </div>
          <div>
            <p className="text-sm font-bold text-primary">Pickup hours</p>
            <p className="mt-1 text-sm text-secondary">A closing time after midnight counts for the day it opened.</p>
            <ul className="mt-3 space-y-2">
              {days.map((name, day) => {
                const period = settings?.hours.find((item) => item.day === day);
                return (
                  <li key={name} className="flex flex-wrap items-center gap-3 text-sm text-primary">
                    <label className="flex w-32 items-center gap-2">
                      <input type="checkbox" name={`day-${day}`} defaultChecked={settings ? period !== undefined : true} className="h-5 w-5" />
                      {name}
                    </label>
                    <input type="time" name={`open-${day}`} aria-label={`${name} opens`} defaultValue={period?.open ?? "10:30"} required className="min-h-11 rounded-lg border border-border bg-white px-3" />
                    <span>to</span>
                    <input type="time" name={`close-${day}`} aria-label={`${name} closes`} defaultValue={period?.close ?? "22:00"} required className="min-h-11 rounded-lg border border-border bg-white px-3" />
                  </li>
                );
              })}
            </ul>
          </div>
          {message ? (
            <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-primary" : "text-error"}`}>{message.text}</p>
          ) : null}
          {canEdit ? (
            <Button type="submit">{pending ? "Saving…" : "Save"}</Button>
          ) : (
            <p className="text-sm text-secondary">Only administrators can change these settings.</p>
          )}
        </fieldset>
      </form>
    </Card>
  );
}
