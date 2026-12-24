"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { savePrices } from "../services/catalogAdminService";
import type { PriceRow, RestaurantPrices } from "../types/catalogAdmin.types";
import { cmsErrorText } from "./cmsErrorText";

type Draft = { price: string; available: boolean };

function draftsFrom(items: PriceRow[]): Record<string, Draft> {
  return Object.fromEntries(
    items.map((row) => [row.variantId, { price: row.price ?? "", available: row.available }]),
  );
}

/**
 * Prices and availability at one restaurant. Only changed rows are sent; an
 * empty price means the restaurant does not sell that variant.
 */
export function PriceEditor({ sheet }: { sheet: RestaurantPrices }) {
  const router = useRouter();
  const [items, setItems] = useState(sheet.items);
  const [drafts, setDrafts] = useState(() => draftsFrom(sheet.items));
  const [applyToAll, setApplyToAll] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [query, setQuery] = useState("");
  const [onlySoldOut, setOnlySoldOut] = useState(false);

  const changed = items.filter((row) => {
    const draft = drafts[row.variantId];
    return draft.price !== (row.price ?? "") || (draft.price !== "" && draft.available !== row.available);
  });

  const term = query.trim().toLowerCase();
  // Changed rows always stay visible, so nothing unseen is saved.
  const visible = items.filter(
    (row) =>
      changed.includes(row) ||
      ((!term || `${row.productName} ${row.variantName}`.toLowerCase().includes(term)) &&
        (!onlySoldOut || (row.price !== null && !row.available))),
  );

  function update(variantId: string, change: Partial<Draft>) {
    setDrafts((all) => ({ ...all, [variantId]: { ...all[variantId], ...change } }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const removed = changed.find((row) => drafts[row.variantId].price === "");
    if (removed) {
      setMessage({
        ok: false,
        text: `${removed.productName} (${removed.variantName}) needs a price. To stop selling it, untick Available.`,
      });
      return;
    }
    setMessage(null);
    setPending(true);
    try {
      const saved = await savePrices(sheet.restaurantId, {
        releaseId: sheet.releaseId,
        applyToAllRestaurants: applyToAll,
        prices: changed.map((row) => ({ variantId: row.variantId, ...drafts[row.variantId] })),
      });
      setItems(saved.items);
      setDrafts(draftsFrom(saved.items));
      setMessage({
        ok: true,
        text: `Saved ${changed.length} ${changed.length === 1 ? "price" : "prices"}${applyToAll ? " at every restaurant" : ""}.`,
      });
      router.refresh();
    } catch (cause) {
      setMessage({ ok: false, text: cmsErrorText(cause) });
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="overflow-clip">
      <form method="post" onSubmit={handleSubmit}>
        {/* Saving stays in reach while the long list scrolls. */}
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-4 border-b border-border bg-white px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-primary">{sheet.restaurantName}</h2>
            <p className="mt-1 hidden text-sm text-secondary sm:block">
              Changes go live when saved. An empty price means this restaurant does not sell it.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-primary">
              <input type="checkbox" checked={applyToAll} onChange={(event) => setApplyToAll(event.target.checked)} className="h-5 w-5" />
              Apply to every restaurant
            </label>
            <Button type="submit" disabled={pending || changed.length === 0}>
              {pending ? "Saving…" : changed.length > 0 ? `Save ${changed.length}` : "Save"}
            </Button>
          </div>
        </div>
        {message ? (
          <p role={message.ok ? "status" : "alert"} className={`border-b border-border px-5 py-2 text-sm ${message.ok ? "text-primary" : "text-error"}`}>
            {message.text}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-4 border-b border-border p-5">
          <label className="grow">
            <span className="sr-only">Search prices</span>
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              // Enter would submit the price form.
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
              }}
              placeholder="Search products"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-primary">
            <input type="checkbox" checked={onlySoldOut} onChange={(event) => setOnlySoldOut(event.target.checked)} className="h-5 w-5" />
            Only unavailable items
          </label>
        </div>
        <fieldset disabled={pending} className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface text-secondary">
              <tr>
                <th className="px-5 py-2 font-bold">Product</th>
                <th className="hidden px-5 py-2 font-bold sm:table-cell">Variant</th>
                <th className="px-2 py-2 font-bold sm:px-5">Price ($)</th>
                <th className="px-5 py-2 font-bold">Available</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row, index) => {
                const first = visible[index - 1]?.productId !== row.productId;
                const draft = drafts[row.variantId];
                return (
                  <tr key={row.variantId} className={first ? "border-t border-border" : ""}>
                    <td className={`px-5 py-2 ${row.productStatus === "hidden" ? "text-secondary" : "text-primary"}`}>
                      <span className={first ? "font-bold" : "sr-only"}>
                        {row.productName}
                        {row.productStatus === "hidden" ? " (hidden)" : ""}
                      </span>
                      <span className="block text-secondary sm:hidden">{row.variantName}</span>
                    </td>
                    <td className="hidden px-5 py-2 text-primary sm:table-cell">{row.variantName}</td>
                    <td className="w-40 px-2 py-2 sm:px-5">
                      <Input
                        value={draft.price}
                        onChange={(event) => {
                          const price = event.target.value.trim();
                          // A variant that starts selling is available unless unticked.
                          update(row.variantId, draft.price === "" && price !== "" ? { price, available: true } : { price });
                        }}
                        inputMode="decimal"
                        pattern="\d{1,5}\.\d{2}"
                        title="A price such as 5.99"
                        placeholder="Not sold"
                        aria-label={`Price of ${row.productName}, ${row.variantName}`}
                        className="tabular-nums"
                      />
                    </td>
                    <td className="px-5 py-2">
                      <input
                        type="checkbox"
                        checked={draft.available}
                        onChange={(event) => update(row.variantId, { available: event.target.checked })}
                        disabled={draft.price === ""}
                        aria-label={`${row.productName}, ${row.variantName} available`}
                        className="h-5 w-5"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {visible.length === 0 ? <p className="p-5 text-sm text-secondary">{items.length === 0 ? "The menu has no products yet." : "No products match."}</p> : null}
        </fieldset>
      </form>
    </Card>
  );
}
