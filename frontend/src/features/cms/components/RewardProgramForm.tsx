"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { saveRewardProgram } from "../services/rewardsService";
import type { RewardProgram, RewardProgramInput } from "../types/rewards.types";
import { SaveMessage } from "./SaveMessage";
import { useSave } from "./useSave";

type NumberField = Exclude<keyof RewardProgramInput, "enabled">;

/** The limits match the API. */
const fields: { name: NumberField; label: string; hint: string; min: number; max: number }[] = [
  { name: "pointsPerDollar", label: "Points per $1", hint: "Counted on the price before tax.", min: 1, max: 100 },
  { name: "expiryDays", label: "Points expire after (days)", hint: "Counted from the customer's last completed order. If you shorten it, everyone keeps their points for at least 30 more days.", min: 30, max: 3650 },
  { name: "rewardsPerOrder", label: "Free rewards per order", hint: "How many free items one order can hold.", min: 1, max: 20 },
  { name: "earningOrdersPerDay", label: "Orders per day that earn", hint: "More orders the same day are fine, but earn nothing.", min: 1, max: 50 },
];

export function RewardProgramForm({ program: initial }: { program: RewardProgram }) {
  const { busy, message, save } = useSave();
  const [program, setProgram] = useState(initial);
  const [enabled, setEnabled] = useState(program.enabled);
  const [values, setValues] = useState<Record<NumberField, string>>({
    pointsPerDollar: String(program.pointsPerDollar),
    expiryDays: String(program.expiryDays),
    rewardsPerOrder: String(program.rewardsPerOrder),
    earningOrdersPerDay: String(program.earningOrdersPerDay),
  });
  const changed = enabled !== program.enabled || fields.some(({ name }) => values[name] !== String(program[name]));

  function submit(event: FormEvent) {
    event.preventDefault();
    void save(async () => {
      const saved = await saveRewardProgram(program, {
        enabled,
        pointsPerDollar: Number(values.pointsPerDollar),
        expiryDays: Number(values.expiryDays),
        rewardsPerOrder: Number(values.rewardsPerOrder),
        earningOrdersPerDay: Number(values.earningOrdersPerDay),
      });
      setProgram(saved);
      return "Saved.";
    });
  }

  return (
    <Card className="p-5">
      <h2 className="text-lg font-bold text-primary">Settings</h2>
      <p className="mb-4 mt-1 max-w-prose text-sm text-secondary">
        Customers with an account earn points on online orders, once online ordering is on. They cannot use points yet.
      </p>
      <form onSubmit={submit} aria-label="Rewards settings">
        <fieldset disabled={busy} className="min-w-0 space-y-5">
          <label className="flex min-h-11 w-fit items-center gap-3 text-sm font-bold text-primary">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(event) => setEnabled(event.target.checked)}
              className="h-5 w-5 accent-brand"
            />
            Rewards are on
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            {fields.map(({ name, label, hint, min, max }) => (
              <div key={name} className="text-sm">
                <label htmlFor={`reward-${name}`} className="block font-bold text-primary">{label}</label>
                <Input
                  id={`reward-${name}`}
                  type="number"
                  required
                  min={min}
                  max={max}
                  step={1}
                  value={values[name]}
                  aria-describedby={`reward-${name}-hint`}
                  onChange={(event) => setValues((all) => ({ ...all, [name]: event.target.value }))}
                  className="mt-1.5 max-w-36"
                />
                <p id={`reward-${name}-hint`} className="mt-1 text-xs text-secondary">
                  {hint} {min} to {max}.
                </p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={!changed}>{busy ? "Saving…" : "Save settings"}</Button>
            <SaveMessage message={message} />
          </div>
        </fieldset>
      </form>
    </Card>
  );
}
