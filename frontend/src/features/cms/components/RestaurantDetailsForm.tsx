"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { createRestaurant, updateRestaurant } from "../services/catalogAdminService";
import type { CmsRestaurant, RestaurantInput } from "../types/catalogAdmin.types";
import { cmsErrorText } from "./cmsErrorText";

const labelClass = "text-sm font-bold text-primary";
const inputClass = "mt-1.5 font-normal";

function text(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

function coordinate(form: FormData, name: string) {
  const value = text(form, name);
  return value === "" ? null : Number(value);
}

function readInput(form: FormData): RestaurantInput {
  return {
    name: text(form, "name"),
    addressLine: text(form, "addressLine"),
    city: text(form, "city"),
    state: text(form, "state"),
    postalCode: text(form, "postalCode"),
    country: text(form, "country") || "US",
    timezone: text(form, "timezone"),
    latitude: coordinate(form, "latitude"),
    longitude: coordinate(form, "longitude"),
    hoursText: text(form, "hoursText"),
    status: form.get("status") === "closed" ? "closed" : "open",
    pickup: form.get("pickup") === "on",
    delivery: form.get("delivery") === "on",
  };
}

/**
 * Add a restaurant, or edit one's details. Ordering hours, tax, and prep time
 * are edited in the ordering settings form; prices under Pricing.
 */
export function RestaurantDetailsForm({
  restaurant,
  menuSources = [],
}: {
  restaurant?: CmsRestaurant;
  /** Restaurants whose menu a new one can start with; only used when adding. */
  menuSources?: CmsRestaurant[];
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(restaurant);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = readInput(form);
    if ((input.latitude === null) !== (input.longitude === null)) {
      setMessage({ ok: false, text: "Give both latitude and longitude, or neither." });
      return;
    }
    setMessage(null);
    setPending(true);
    try {
      if (!current) {
        const copyMenuFrom = text(form, "copyMenuFrom");
        const created = await createRestaurant({
          ...input,
          id: text(form, "id") || undefined,
          copyMenuFrom: copyMenuFrom || undefined,
        });
        router.push(`/cms/restaurants?restaurant=${encodeURIComponent(created.id)}`);
        return;
      }
      const saved = await updateRestaurant(current.id, { ...input, updatedAt: current.updatedAt });
      setCurrent(saved);
      setMessage({ ok: true, text: "Saved." });
      router.refresh();
    } catch (cause) {
      setMessage({ ok: false, text: cmsErrorText(cause) });
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-xl font-bold text-primary">{current ? "Restaurant details" : "Add a restaurant"}</h2>
      <p className="mt-1 text-sm text-secondary">
        {current
          ? current.hasMenu
            ? "Changes go live when saved."
            : "This restaurant has no menu yet. Set prices under Pricing, or run an import."
          : "It appears in restaurant search as soon as it is saved."}
      </p>

      <form method="post" onSubmit={handleSubmit} className="mt-6">
        <fieldset disabled={pending} className="grid gap-4 md:grid-cols-2">
          <label className={labelClass}>
            Name
            <Input name="name" required maxLength={120} defaultValue={current?.name} className={inputClass} />
          </label>
          {current ? (
            <p className={labelClass}>
              ID
              <span className="mt-1.5 block font-normal text-secondary">{current.id}</span>
            </p>
          ) : (
            <label className={labelClass}>
              ID (optional)
              <Input name="id" maxLength={80} pattern="[a-z0-9][a-z0-9_\-]*" title="Lowercase letters, digits, dashes, and underscores" className={inputClass} />
              <span className="mt-1 block text-xs font-normal text-secondary">Made from the name when empty. It cannot change later.</span>
            </label>
          )}
          <label className={`${labelClass} md:col-span-2`}>
            Street address
            <Input name="addressLine" required maxLength={200} defaultValue={current?.addressLine} className={inputClass} />
          </label>
          <label className={labelClass}>
            City
            <Input name="city" required maxLength={100} defaultValue={current?.city} className={inputClass} />
          </label>
          <label className={labelClass}>
            State
            <Input name="state" required maxLength={50} defaultValue={current?.state} className={inputClass} />
          </label>
          <label className={labelClass}>
            ZIP code
            <Input name="postalCode" required maxLength={20} defaultValue={current?.postalCode} className={inputClass} />
          </label>
          <label className={labelClass}>
            Country
            <Input name="country" maxLength={50} defaultValue={current?.country ?? "US"} className={inputClass} />
          </label>
          <label className={labelClass}>
            Time zone
            <Input name="timezone" required maxLength={64} defaultValue={current?.timezone ?? "America/New_York"} className={inputClass} />
            <span className="mt-1 block text-xs font-normal text-secondary">For example America/New_York.</span>
          </label>
          <label className={labelClass}>
            Status
            <select name="status" defaultValue={current?.status ?? "open"} className="mt-1.5 block min-h-12 w-full rounded-lg border border-border bg-white px-4 font-normal text-primary">
              <option value="open">Open</option>
              <option value="closed">Closed (listed, takes no orders)</option>
            </select>
          </label>
          <label className={labelClass}>
            Latitude
            <Input name="latitude" type="number" step="any" min={-90} max={90} defaultValue={current?.latitude ?? ""} className={inputClass} />
          </label>
          <label className={labelClass}>
            Longitude
            <Input name="longitude" type="number" step="any" min={-180} max={180} defaultValue={current?.longitude ?? ""} className={inputClass} />
          </label>
          <label className={`${labelClass} md:col-span-2`}>
            Hours text
            <Input name="hoursText" maxLength={120} defaultValue={current?.hoursText} className={inputClass} />
            <span className="mt-1 block text-xs font-normal text-secondary">
              Shown only when the ordering settings have no hours.
            </span>
          </label>
          <div className="flex flex-wrap gap-6 md:col-span-2">
            <label className="flex items-center gap-2 text-sm text-primary">
              <input type="checkbox" name="pickup" defaultChecked={current?.pickup ?? true} className="h-5 w-5" />
              Pickup
            </label>
            <label className="flex items-center gap-2 text-sm text-primary">
              <input type="checkbox" name="delivery" defaultChecked={current?.delivery ?? true} className="h-5 w-5" />
              Delivery
            </label>
          </div>
          {!current ? (
            <label className={`${labelClass} md:col-span-2`}>
              Start with the menu and prices of
              <select name="copyMenuFrom" defaultValue={menuSources[0]?.id ?? ""} className="mt-1.5 block min-h-12 w-full rounded-lg border border-border bg-white px-4 font-normal text-primary">
                <option value="">No restaurant (set prices later)</option>
                {menuSources.map((source) => (
                  <option key={source.id} value={source.id}>{source.name} ({source.city})</option>
                ))}
              </select>
            </label>
          ) : null}
          <div className="flex flex-wrap items-center gap-4 md:col-span-2">
            <Button type="submit">{pending ? "Saving…" : current ? "Save details" : "Add restaurant"}</Button>
            {message ? (
              <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-primary" : "text-error"}`}>
                {message.text}
              </p>
            ) : null}
          </div>
        </fieldset>
      </form>
    </Card>
  );
}
