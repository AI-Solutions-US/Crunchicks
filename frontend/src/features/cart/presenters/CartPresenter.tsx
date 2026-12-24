"use client";

import Link from "next/link";
import { offeredFulfillmentModes } from "@/src/features/restaurants/types/restaurant.types";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { Icon } from "@/src/components/shared/Icon";
import { Button } from "@/src/components/ui/Button";
import { CartItemRow } from "../components/CartItemRow";
import type { CartItem, CartTotals, FulfillmentMode } from "../types/cart.types";

type Props = {
  items: CartItem[];
  fulfillmentMode: FulfillmentMode;
  totals: CartTotals;
  onFulfillmentChange: (mode: FulfillmentMode) => void;
  onQuantityChange: (itemId: string, quantity: number) => void;
};

function SignInBanner() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-5 py-4 shadow-[0_1px_4px_rgba(32,22,14,.08)]">
      <div>
        <p className="text-base font-bold text-primary">Already have an account?</p>
        <p className="text-sm text-secondary">Earn points towards your next meal.</p>
      </div>
      <Link
        href="/signup"
        className="inline-flex min-h-10 items-center rounded-full bg-brand px-6 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
      >
        Sign In
      </Link>
    </div>
  );
}

export function CartPresenter({
  items,
  fulfillmentMode,
  totals,
  onFulfillmentChange,
  onQuantityChange,
}: Props) {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-surface pb-12 md:min-h-[calc(100vh-6rem)]">
      <div className="mx-auto max-w-[1120px] px-4 py-4 md:py-6">
        <SignInBanner />

        <h1 className="mt-6 text-2xl font-bold text-primary md:text-[28px]">
          Your Bag
        </h1>

        {items.length === 0 ? (
          <div className="mt-3 rounded-lg bg-white px-5 py-10 text-center shadow-[0_1px_4px_rgba(32,22,14,.08)]">
            <FoodIllustration
              variant="chicken"
              className="mx-auto h-28 w-36 bg-white"
            />
            <h2 className="mt-4 text-xl font-bold text-primary">
              Ah, your bag is empty...
            </h2>
            <p className="mt-1 text-sm text-secondary">
              Add items to drum up deliciousness!
            </p>
            <Link
              href="/menu"
              className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-8 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
            >
              Explore menu
            </Link>
          </div>
        ) : (
          <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_360px]">
            <section className="rounded-lg bg-white px-5 py-4 shadow-[0_1px_4px_rgba(32,22,14,.08)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div>
                  <h2 className="text-lg font-bold text-primary">Fulfillment</h2>
                  <Link
                    href="/store-locator?callbackUrl=/bag"
                    className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-brand"
                  >
                    <Icon name="location" className="h-4 w-4" />
                    Choose a location
                  </Link>
                </div>
                <div
                  className="flex rounded-full bg-surface p-1"
                  role="group"
                  aria-label="Fulfillment mode"
                >
                  {offeredFulfillmentModes.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      className={`rounded-full px-4 py-2 text-sm font-bold capitalize transition-colors ${
                        fulfillmentMode === mode
                          ? "bg-white text-brand shadow-sm"
                          : "text-secondary"
                      }`}
                      aria-pressed={fulfillmentMode === mode}
                      onClick={() => onFulfillmentChange(mode)}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-4 text-sm text-secondary">
                {fulfillmentMode === "pickup"
                  ? "Choose a restaurant at checkout for pickup."
                  : "Delivery availability and fees vary by restaurant."}
              </p>
              <ul className="mt-1">
                {items.map((item) => (
                  <CartItemRow
                    key={item.id}
                    item={item}
                    onQuantityChange={(quantity) => onQuantityChange(item.id, quantity)}
                  />
                ))}
              </ul>
            </section>

            <aside className="h-fit rounded-lg bg-white px-5 py-5 shadow-[0_1px_4px_rgba(32,22,14,.08)] lg:sticky lg:top-28">
              <h2 className="text-xl font-bold text-primary">Order summary</h2>
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-secondary">Subtotal</dt>
                  <dd className="font-bold">${totals.subtotal.toFixed(2)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-secondary">Estimated tax</dt>
                  <dd className="font-bold">${totals.tax.toFixed(2)}</dd>
                </div>
                {fulfillmentMode === "delivery" && (
                  <div className="flex justify-between">
                    <dt className="text-secondary">Delivery fee</dt>
                    <dd className="font-bold">${totals.deliveryFee.toFixed(2)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-4 text-base font-bold">
                  <dt>Total</dt>
                  <dd>${totals.total.toFixed(2)}</dd>
                </div>
              </dl>
              <Button className="mt-6 w-full" onClick={() => undefined}>
                Continue to checkout
              </Button>
              <p className="mt-3 text-center text-xs leading-5 text-secondary">
                Online ordering is not open yet.
              </p>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
