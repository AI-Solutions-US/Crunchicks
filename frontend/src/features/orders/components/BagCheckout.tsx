"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { DishPicture } from "@/src/components/shared/DishPicture";
import { Icon } from "@/src/components/shared/Icon";
import { Button } from "@/src/components/ui/Button";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { QuantityStepper } from "@/src/components/ui/QuantityStepper";
import { AccountField } from "@/src/features/account/components/AccountField";
import { useAccount } from "@/src/features/account/hooks/useAccount";
import { useSharedCart } from "@/src/features/cart/hooks/useCart";
import { useSelectedLocation } from "@/src/features/restaurants/hooks/useSelectedLocation";
import { pointsText } from "@/src/features/rewards/pointsText";
import { useSignupModal } from "@/src/features/signup/hooks/useSignupModal";
import { isApiError } from "@/src/lib/api/errors";
import { formatAmount, formatTime } from "../orderFormat";
import { getQuote, placeOrder } from "../services/orderService";
import type { PlaceOrderInput, Quote, QuoteInput } from "../types/order.types";
import { TotalRows } from "./TotalRows";

const QUOTE_DELAY_MS = 250;
const ASAP = "asap";

type QuoteState = { key: string; quote: Quote | null; failed: boolean };

/** The server's price for the bag, asked again whenever the bag changes. */
function useQuote(input: QuoteInput | null) {
  const key = input ? JSON.stringify(input) : "";
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<QuoteState>({ key: "", quote: null, failed: false });

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      getQuote(JSON.parse(key) as QuoteInput, controller.signal)
        .then((quote) => setState({ key, quote, failed: false }))
        .catch(() => {
          if (!controller.signal.aborted) setState({ key, quote: null, failed: true });
        });
    }, QUOTE_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, attempt]);

  const refresh = useCallback(() => setAttempt((count) => count + 1), []);
  const current = state.key === key;
  return {
    quote: current ? state.quote : null,
    failed: current && state.failed,
    refresh,
  };
}

function placeErrorText(cause: unknown): string {
  if (isApiError(cause)) {
    if (cause.status === 409 || cause.status === 429) return cause.message;
    if (cause.details.some((detail) => detail.field === "body.contactPhone")) {
      return "Enter a 10-digit US phone number.";
    }
  }
  return "We could not confirm your order. Please try again; you will not be given two orders.";
}

export function BagCheckout() {
  const router = useRouter();
  const { items, isLoaded, setQuantity, removeItem, clear } = useSharedCart();
  const { selectedStore } = useSelectedLocation();
  const { customer, status: accountStatus } = useAccount();
  const { openModal } = useSignupModal();
  const [pickup, setPickup] = useState(ASAP);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const attempt = useRef({ body: "", key: "" });

  const input = useMemo<QuoteInput | null>(() => {
    if (!selectedStore) return null;
    const lines = items.flatMap((item) =>
      item.configuration ? [{ ...item.configuration, quantity: item.quantity }] : [],
    );
    return lines.length > 0 ? { restaurantId: selectedStore.id, items: lines } : null;
  }, [items, selectedStore]);
  const { quote, failed, refresh } = useQuote(input);
  const ordering = quote?.ordering;
  const pickupValue =
    ordering && (pickup === ASAP ? !ordering.asapAt : !ordering.slots.includes(pickup))
      ? ordering.asapAt
        ? ASAP
        : (ordering.slots[0] ?? "")
      : pickup;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!input || !quote?.total) return;
    const form = new FormData(event.currentTarget);
    const order: Omit<PlaceOrderInput, "idempotencyKey"> = {
      ...input,
      contactName: String(form.get("contactName")),
      contactPhone: String(form.get("contactPhone")),
      pickupAt: pickupValue === ASAP ? null : pickupValue,
      includeUtensils: form.get("includeUtensils") !== null,
      expectedTotal: quote.total,
    };
    // Trying the same order again must reuse its key, or it could be placed twice.
    const body = JSON.stringify(order);
    if (attempt.current.body !== body) {
      attempt.current = { body, key: crypto.randomUUID() };
    }
    setError(null);
    setPending(true);
    try {
      const placed = await placeOrder({ ...order, idempotencyKey: attempt.current.key });
      clear();
      router.push(`/orders/${placed.id}`);
    } catch (cause) {
      setError(placeErrorText(cause));
      setPending(false);
      if (isApiError(cause) && cause.status === 409) refresh();
    }
  }

  return (
    <div className="min-h-screen bg-white pb-16">
      <header className="relative flex min-h-14 items-center justify-center border-b border-border">
        <Link href="/menu" aria-label="Close bag" className="absolute left-2 grid h-12 w-12 place-items-center text-primary">
          <Icon name="close" className="h-6 w-6" />
        </Link>
        <h1 className="text-lg font-bold text-primary">Pick Up Order</h1>
      </header>

      <div className="mx-auto max-w-2xl space-y-10 px-4 pt-6 text-primary">
        <section>
          <h2 className="text-2xl font-bold">Restaurant</h2>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-lg font-bold">{selectedStore?.name ?? "Choose a restaurant"}</p>
              <p className="text-sm text-secondary">
                {selectedStore
                  ? `${selectedStore.addressLine}, ${selectedStore.city}, ${selectedStore.state} ${selectedStore.postalCode}`
                  : "Prices and availability depend on the restaurant."}
              </p>
            </div>
            <Link href="/store-locator?callbackUrl=%2Fbag" className="rounded-full border border-border px-4 py-1.5 text-sm font-bold">
              {selectedStore ? "Change" : "Choose"}
            </Link>
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold">Your bag</h2>
          {!isLoaded || pending ? (
            <LoadingState label={pending ? "Placing your order" : "Loading your bag"} size="inline" />
          ) : items.length === 0 ? (
            <p className="mt-4 text-sm text-secondary">
              Your bag is empty.{" "}
              <Link href="/menu" className="font-bold text-brand underline">View the menu</Link>
            </p>
          ) : null}
          {pending ? null : (
            <ul className="mt-2 divide-y divide-border">
              {items.map((item, index) => {
                const line = quote?.lines[index];
                return (
                  <li key={item.id} className="flex gap-4 py-4">
                    <DishPicture
                      photo={item.photo}
                      sizes="7rem"
                      variant={item.art}
                      className="h-16 w-16 shrink-0 rounded-lg bg-cream sm:h-20 sm:w-20"
                    />
                    <div className="min-w-0 grow">
                      <div className="flex justify-between gap-4">
                        <div>
                          <p className="font-bold">{item.name}</p>
                          {item.customizationLines?.length ? (
                            <p className="text-sm text-secondary">{item.customizationLines.join(", ")}</p>
                          ) : null}
                        </div>
                        <p className="font-bold">
                          {line?.lineTotal ? formatAmount(line.lineTotal, quote?.currency) : "—"}
                        </p>
                      </div>
                      {line?.issues.length ? (
                        <p role="alert" className="mt-2 text-sm text-error">
                          {line.issues[0].message} Change or remove this item to continue.
                        </p>
                      ) : null}
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div className="flex gap-4 text-sm font-bold text-brand">
                          <Link
                            href={`/menu/picker/${encodeURIComponent(item.menuItemId)}?isEdit=true&isFromCart=true&cartLineId=${encodeURIComponent(item.id)}&callbackUrl=%2Fbag`}
                            className="underline"
                          >
                            Edit
                          </Link>
                          <button type="button" className="underline" onClick={() => removeItem(item.id)}>
                            Remove
                          </button>
                        </div>
                        <QuantityStepper compact value={item.quantity} onChange={(quantity) => setQuantity(item.id, quantity)} label={`Quantity for ${item.name}`} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {input && !quote && !failed ? <LoadingState label="Updating the total" size="inline" /> : null}
          {failed ? (
            <div role="alert" className="mt-4 rounded-lg border border-error p-4 text-sm">
              <p>We could not get the current prices.</p>
              <button type="button" className="mt-2 font-bold text-brand underline" onClick={refresh}>Try again</button>
            </div>
          ) : null}
          {quote ? (
            <div className="mt-4 rounded-lg bg-surface p-4">
              <TotalRows {...quote} />
              {quote.tax === null ? (
                <p className="mt-2 text-xs text-secondary">Tax is not set up for this restaurant yet.</p>
              ) : null}
              {quote.rewardPoints !== null && accountStatus === "signed-in" ? (
                <p className="mt-3 text-sm font-bold">You will earn {pointsText(quote.rewardPoints)}.</p>
              ) : null}
              {quote.rewardPoints !== null && accountStatus === "guest" ? (
                <p className="mt-3 text-sm">
                  <button type="button" className="font-bold text-brand underline" onClick={() => openModal("login")}>Log in</button>{" "}
                  to earn {pointsText(quote.rewardPoints)} with this order.
                </p>
              ) : null}
            </div>
          ) : null}
        </section>

        {ordering && ordering.state !== "open" ? (
          <p role="status" className="rounded-lg bg-cream p-4 text-sm font-bold">{ordering.message}</p>
        ) : null}

        {quote && ordering?.state === "open" ? (
          <form
            // Fills in the customer's details once the account has loaded.
            key={customer?.id ?? "guest"}
            method="post"
            onSubmit={handleSubmit}
            className="space-y-10"
          >
            <section>
              <h2 className="text-2xl font-bold">Pickup time</h2>
              {ordering.message ? <p className="mt-2 text-sm text-secondary">{ordering.message}</p> : null}
              <label className="mt-3 block text-sm font-bold">
                When should it be ready?
                <select
                  value={pickupValue}
                  onChange={(event) => setPickup(event.target.value)}
                  className="mt-1.5 min-h-12 w-full rounded-lg border border-border bg-white px-4 text-base font-normal"
                >
                  {ordering.asapAt ? (
                    <option value={ASAP}>As soon as possible (about {formatTime(ordering.asapAt, quote.timezone)})</option>
                  ) : null}
                  {ordering.slots.map((slot) => (
                    <option key={slot} value={slot}>{formatTime(slot, quote.timezone)}</option>
                  ))}
                </select>
              </label>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold">Your details</h2>
              {accountStatus === "guest" ? (
                <p className="text-sm text-secondary">
                  Ordering as a guest.{" "}
                  <button type="button" className="font-bold text-brand underline" onClick={() => openModal("login")}>Log in</button>{" "}
                  to keep your order history.
                </p>
              ) : null}
              <AccountField label="Name" name="contactName" autoComplete="name" maxLength={120} required defaultValue={customer ? `${customer.firstName} ${customer.lastName}` : ""} />
              <AccountField label="Phone" name="contactPhone" type="tel" autoComplete="tel" maxLength={30} required defaultValue={customer?.phone ?? ""} />
              <label className="flex items-center gap-3 text-sm">
                <input type="checkbox" name="includeUtensils" className="h-5 w-5" />
                Include utensils and napkins
              </label>
            </section>

            {error ? <p role="alert" className="text-sm text-error">{error}</p> : null}
            <Button type="submit" className="w-full" disabled={pending || !quote.valid || !quote.total || !pickupValue}>
              {pending ? "Placing your order…" : `Place order${quote.total ? ` · ${formatAmount(quote.total, quote.currency)}` : ""}`}
            </Button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
