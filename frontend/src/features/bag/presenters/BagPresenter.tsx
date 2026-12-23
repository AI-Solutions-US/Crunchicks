import Link from "next/link";
import { DishPicture } from "@/src/components/shared/DishPicture";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { Icon } from "@/src/components/shared/Icon";
import { Input } from "@/src/components/ui/Input";
import { QuantityStepper } from "@/src/components/ui/QuantityStepper";
import { MapSurface } from "@/src/features/restaurants/components/MapSurface";
import type { StoreSummary } from "@/src/features/restaurants/types/restaurant.types";
import {
  bagAddOns,
  pickupContext,
  pickupTimes,
  signupBenefits,
} from "../data/mockBag";
import type { BagAddOn, BagLine } from "../types/bag.types";

type BagPresenterProps = {
  lines: BagLine[];
  selectedStore: StoreSummary | null;
  pickupTime: string;
  includeUtensils: boolean;
  email: string;
  addOnQuantities: Record<string, number>;
  onClose: () => void;
  onPickupTimeChange: (time: string) => void;
  onIncludeUtensilsChange: (include: boolean) => void;
  onEmailChange: (email: string) => void;
  onQuantityChange: (lineId: string, quantity: number) => void;
  onAddAddOn: (addOnId: string) => void;
  onCondiments: () => void;
  onSignIn: () => void;
};

function TotalsError() {
  return (
    <div className="mt-5 rounded-lg border border-error bg-error/5 p-4">
      <p className="font-bold text-error">Something Went Wrong</p>
      <p className="mt-1 text-sm text-secondary">
        Unable to retrieve taxes and totals from this restaurant at this time.
      </p>
    </div>
  );
}

function AddOnCard({
  addOn,
  quantity,
  onAdd,
}: {
  addOn: BagAddOn;
  quantity: number;
  onAdd: (addOnId: string) => void;
}) {
  return (
    <div className="flex w-[172px] shrink-0 flex-col rounded-lg border border-border bg-white p-3">
      <FoodIllustration variant={addOn.art} className="h-20 w-full bg-white" />
      <p className="mt-2 text-sm font-bold leading-5 text-primary">{addOn.label}</p>
      <p className="mt-1 text-xs text-secondary">
        {addOn.calories} Cal ∙{" "}
        <span className="font-bold text-brand">
          +${addOn.priceDelta.toFixed(2)}
        </span>
      </p>
      <button
        type="button"
        onClick={() => onAdd(addOn.id)}
        aria-label={`Add one ${addOn.label} to your bag?`}
        className="mt-2 grid h-8 w-8 place-items-center rounded-full bg-brand text-white transition-colors hover:bg-brand-dark"
      >
        <Icon name="plus" className="h-4 w-4" />
        {quantity > 0 ? (
          <span className="sr-only">Currently {quantity} added</span>
        ) : null}
      </button>
    </div>
  );
}

export function BagPresenter({
  lines,
  selectedStore,
  pickupTime,
  includeUtensils,
  email,
  addOnQuantities,
  onClose,
  onPickupTimeChange,
  onIncludeUtensilsChange,
  onEmailChange,
  onQuantityChange,
  onAddAddOn,
  onCondiments,
  onSignIn,
}: BagPresenterProps) {
  const callbackUrl = encodeURIComponent("/bag");

  return (
    <div className="min-h-screen bg-white pb-16">
      <header className="relative flex min-h-14 items-center justify-center border-b border-border bg-white">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close bag"
          className="absolute left-2 grid h-12 w-12 place-items-center text-primary"
        >
          <Icon name="close" className="h-6 w-6" />
        </button>
        <h1 className="text-lg font-bold text-primary">Pick Up Order</h1>
      </header>

      <main className="mx-auto max-w-[1120px] px-4 pb-16 pt-6 md:px-8">
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface px-4 py-3">
          <div>
            <p className="font-bold text-primary">Already have an account?</p>
            <p className="text-sm text-secondary">
              Earn points towards your next meal.
            </p>
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="min-h-10 rounded-full border border-brand px-6 text-sm font-bold text-brand"
          >
            Sign In
          </button>
        </section>

        <section className="mt-8">
          <h2 className="text-2xl font-bold text-primary">Pick Up Details</h2>
          <div className="mt-3 flex items-start gap-3 rounded-lg bg-surface-soft p-4">
            <Icon name="location" className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
            <div>
              <p className="font-bold text-primary">
                Have you chosen the right location?
              </p>
              <p className="text-sm text-secondary">
                You appear to be in a different time zone than this restaurant.
              </p>
            </div>
          </div>

          <div className="relative mt-4 h-[200px] overflow-hidden rounded-lg border border-border">
            <MapSurface
              stores={selectedStore ? [selectedStore] : []}
              selectedId={selectedStore?.id}
              onSelect={() => {}}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-lg font-bold text-primary">
                {selectedStore?.name ?? "Choose a restaurant"}
              </p>
              <p className="text-sm text-secondary">
                {selectedStore
                  ? `${selectedStore.addressLine}, ${selectedStore.city}, ${selectedStore.state} ${selectedStore.postalCode}`
                  : "Select a location to see availability and prices."}
              </p>
              <p className="mt-1 text-sm text-secondary">
                {selectedStore
                  ? `${selectedStore.status === "open" ? "Open" : "Closed"} ∙ Order ahead ${selectedStore.orderAheadHours}`
                  : null}
              </p>
            </div>
            <Link
              href={`/store-locator?callbackUrl=${callbackUrl}`}
              className="min-h-[34px] rounded-full border border-border px-4 py-1.5 text-sm font-bold text-primary"
            >
              Change Restaurant
            </Link>
          </div>
          <a
            href={selectedStore?.healthRatingUrl ?? "/support"}
            className="mt-3 inline-block text-sm font-bold text-brand underline"
          >
            NYC Restaurant Health Ratings
          </a>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-primary">Pick Up Time</h2>
          <p className="mt-2 text-sm text-secondary">
            This restaurant opens today at {pickupContext.opensAt}.
          </p>
          <p className="mt-1 text-sm text-secondary">
            {pickupContext.orderAheadMessage}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="min-h-[34px] rounded-full border border-border px-5 text-sm font-bold text-primary"
            >
              Later
            </button>
            <span className="text-sm text-secondary">Choose day and time.</span>
            <button
              type="button"
              className="min-h-[34px] rounded-full border border-border px-4 text-sm font-bold text-primary"
            >
              Choose
            </button>
          </div>
          <div className="hide-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Pickup times">
            {pickupTimes.map((time) => {
              const isSelected = pickupTime === time.id;
              return (
                <button
                  key={time.id}
                  type="button"
                  onClick={() => onPickupTimeChange(time.id)}
                  aria-pressed={isSelected}
                  className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
                    isSelected
                      ? "border-brand bg-brand text-white"
                      : "border-border bg-white text-primary hover:border-brand"
                  }`}
                >
                  {time.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-primary">Your Bag</h2>
          {lines.length === 0 ? (
            <div className="mt-4 rounded-lg border border-border p-6 text-center">
              <p className="text-sm text-secondary">Your bag is empty.</p>
              <Link href="/menu" className="mt-3 inline-block font-bold text-brand underline">
                Return to Menu
              </Link>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-border border-y border-border">
              {lines.map((line) => (
                <article key={line.id} className="flex gap-3 py-4">
                  <DishPicture
                    photo={line.photo}
                    sizes="6rem"
                    variant={line.art}
                    className="h-[48px] w-[64px] shrink-0 overflow-hidden rounded bg-white"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="font-bold text-primary">{line.name}</h3>
                      <p className="font-bold text-primary">
                        ${(line.unitPrice * line.quantity).toFixed(2)}
                      </p>
                    </div>
                    {line.customizationLines && line.customizationLines.length > 0 ? (
                      <ul className="mt-1 text-sm text-secondary">
                        {line.customizationLines.map((detail) => (
                          <li key={detail}>{detail}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-sm text-secondary">{line.description}</p>
                    )}
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <Link
                        href={`/menu/picker/${line.menuItemId}?isEdit=true&isFromCart=true&cartLineId=${encodeURIComponent(line.id)}&callbackUrl=${callbackUrl}`}
                        className="text-sm font-bold text-brand underline"
                      >
                        Edit
                      </Link>
                      <QuantityStepper
                        value={line.quantity}
                        onChange={(quantity) => onQuantityChange(line.id, quantity)}
                        compact
                        label={`Quantity for ${line.name}`}
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          <TotalsError />

          <label className="mt-5 flex items-center gap-3">
            <input
              type="checkbox"
              checked={includeUtensils}
              onChange={(event) => onIncludeUtensilsChange(event.target.checked)}
              className="h-5 w-5"
            />
            <span>
              <span className="block font-bold text-primary">Include Utensils?</span>
              <span className="block text-sm text-secondary">
                Straws, Napkin, Fork
              </span>
            </span>
          </label>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onCondiments}
              className="min-h-[38px] rounded-full border border-border px-5 text-sm font-bold text-primary"
            >
              Add Condiments
            </button>
            <Link
              href="/menu"
              className="grid min-h-[38px] place-items-center rounded-full border border-border px-5 text-sm font-bold text-primary"
            >
              Return to Menu
            </Link>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-primary">Recommended for You</h2>
          <div className="hide-scrollbar mt-4 flex gap-3 overflow-x-auto pb-2">
            {bagAddOns.map((addOn) => (
              <AddOnCard
                key={addOn.id}
                addOn={addOn}
                quantity={addOnQuantities[addOn.id] ?? 0}
                onAdd={onAddAddOn}
              />
            ))}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-primary">Optional Signup</h2>
          <ol className="mt-3 grid gap-2">
            {signupBenefits.map((benefit, index) => (
              <li key={benefit} className="flex gap-2 text-sm text-secondary">
                <span className="font-bold text-primary">{index + 1}.</span>
                <span>{benefit}</span>
              </li>
            ))}
          </ol>
          <div className="mt-4">
            <Input
              type="email"
              value={email}
              onChange={(event) => onEmailChange(event.target.value)}
              placeholder="Email address"
              aria-label="Email address for rewards signup"
            />
          </div>
          <p className="mt-3 text-xs leading-5 text-secondary">
            By entering an email and placing an order, you also agree to create an
            account and to the Rewards Terms.
          </p>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-primary">Select Payment Method</h2>
          <div className="mt-3 grid gap-2">
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="min-h-10 w-full rounded-full border border-border bg-surface text-sm font-bold text-secondary"
            >
              Order with
            </button>
            <button
              type="button"
              disabled
              aria-disabled="true"
              aria-label="PayPal"
              className="grid min-h-10 w-full place-items-center rounded-full border border-border bg-surface text-secondary"
            >
              <span
                aria-hidden="true"
                className="grid h-7 w-7 place-items-center rounded-full border border-current text-xs font-black italic"
              >
                P
              </span>
            </button>
            {["Credit Card", "Gift Card"].map((label) => (
              <button
                key={label}
                type="button"
                disabled
                aria-disabled="true"
                className="min-h-10 w-full rounded-full border border-border bg-surface text-sm font-bold text-secondary"
              >
                {label}
              </button>
            ))}
          </div>
          <TotalsError />
          <p className="mt-4 text-xs leading-5 text-secondary">
            By placing an order, you agree to the Privacy Policy, Mobile Order and
            Payment Terms, and Terms of Service. No changes to the order can be
            made after placing your order.
          </p>
        </section>
      </main>
    </div>
  );
}
