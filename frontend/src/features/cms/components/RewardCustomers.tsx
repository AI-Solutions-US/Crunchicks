"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { changeText, entryText, pointsText } from "@/src/features/rewards/pointsText";
import { adjustPoints, findCustomerPoints } from "../services/rewardsService";
import type { CustomerPoints } from "../types/rewards.types";
import { SaveMessage } from "./SaveMessage";
import { useSave } from "./useSave";

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(new Date(iso));
}

/** Finds one customer by email, to see or correct their points. */
export function RewardCustomers() {
  const { busy, message, save } = useSave();
  const [email, setEmail] = useState("");
  const [customer, setCustomer] = useState<CustomerPoints | null>(null);

  function find(event: FormEvent) {
    event.preventDefault();
    void save(async () => {
      setCustomer(null);
      setCustomer(await findCustomerPoints(email));
    });
  }

  return (
    <Card className="p-5">
      <h2 className="text-lg font-bold text-primary">Customer points</h2>
      <p className="mb-4 mt-1 max-w-prose text-sm text-secondary">
        See how a customer got their points, or correct them, for example after a problem with an order.
      </p>
      <form onSubmit={find} aria-label="Find a customer">
        <fieldset disabled={busy} className="flex min-w-0 flex-wrap items-end gap-3">
          <label className="block w-full max-w-sm text-sm font-bold text-primary">
            Email address
            <Input type="email" required maxLength={254} autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 font-normal" />
          </label>
          <Button type="submit" variant="secondary" className="min-h-12">Find</Button>
        </fieldset>
        <SaveMessage message={message} />
      </form>
      {customer ? <Points key={customer.customerId} customer={customer} onChange={setCustomer} /> : null}
    </Card>
  );
}

function Points({ customer, onChange }: { customer: CustomerPoints; onChange: (customer: CustomerPoints) => void }) {
  const { busy, message, save } = useSave();
  const [remove, setRemove] = useState(false);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const { balance, entries } = customer;

  function submit(event: FormEvent) {
    event.preventDefault();
    void save(async () => {
      const points = Number(amount);
      onChange(await adjustPoints(customer, remove ? -points : points, reason));
      setAmount("");
      setReason("");
      return `${pointsText(points)} ${remove ? "removed" : "added"}.`;
    });
  }

  return (
    <div className="mt-5 space-y-5 border-t border-border pt-5">
      <div>
        <p className="font-bold text-primary">{customer.name}</p>
        <p className="text-sm text-secondary">{customer.email}</p>
        <p className="mt-2 text-2xl font-bold text-primary">{pointsText(balance.points)}</p>
        {balance.expiresAt ? <p className="text-sm text-secondary">Expire on {formatDate(balance.expiresAt)}</p> : null}
      </div>

      <form onSubmit={submit} aria-label="Change points" className="rounded-lg bg-surface p-4">
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <div className="flex gap-5 text-sm font-bold text-primary">
            {[false, true].map((value) => (
              <label key={String(value)} className="flex min-h-11 items-center gap-2">
                <input type="radio" name="change" checked={remove === value} onChange={() => setRemove(value)} className="h-5 w-5 accent-brand" />
                {value ? "Remove points" : "Add points"}
              </label>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
            <label className="block text-sm font-bold text-primary">
              Points
              <Input type="number" required min={1} max={remove ? balance.points : 100000} step={1} value={amount} onChange={(event) => setAmount(event.target.value)} className="mt-1.5 font-normal" />
            </label>
            <label className="block text-sm font-bold text-primary">
              Reason
              <Input required minLength={3} maxLength={200} value={reason} onChange={(event) => setReason(event.target.value)} className="mt-1.5 font-normal" />
              <span className="mt-1 block text-xs font-normal text-secondary">Only staff see it.</span>
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit">{busy ? "Saving…" : remove ? "Remove points" : "Add points"}</Button>
            <SaveMessage message={message} />
          </div>
        </fieldset>
      </form>

      {entries.length === 0 ? (
        <p className="text-sm text-secondary">No points yet.</p>
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {entries.map((entry) => (
            <li key={entry.id} className="flex justify-between gap-4 py-3 text-sm">
              <span className="min-w-0">
                <span className="block font-bold text-primary">
                  {entry.kind === "adjusted" ? `${entry.points > 0 ? "Added" : "Removed"} by ${entry.staffName ?? "staff"}` : entryText(entry)}
                </span>
                {entry.reason ? <span className="block break-words text-primary">{entry.reason}</span> : null}
                <span className="text-secondary">{formatDate(entry.createdAt)}</span>
              </span>
              <span className="font-bold tabular-nums text-primary">{changeText(entry.points)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
