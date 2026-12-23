import Link from "next/link";
import { Icon } from "@/src/components/shared/Icon";
import type { StoreSummary } from "../types/restaurant.types";

type RestaurantResultCardProps = {
  store: StoreSummary;
  isSelected: boolean;
  onPick: (store: StoreSummary) => void;
};

export function RestaurantResultCard({
  store,
  isSelected,
  onPick,
}: RestaurantResultCardProps) {
  return (
    <li className="rounded-lg border border-border bg-white p-4 shadow-[0_1px_4px_rgba(32,22,14,0.08)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-bold text-primary">{store.name}</h3>
          <p className="mt-1 text-sm leading-5 text-secondary">
            {store.addressLine}
            <br />
            {store.city}, {store.state} {store.postalCode}
          </p>
          {store.orderAheadHours || store.status === "closed" ? (
            <p className="mt-2 text-xs font-bold uppercase tracking-wide text-secondary">
              {[
                store.status === "closed" ? "Currently Closed" : "Currently Open",
                store.orderAheadHours && `Order Ahead ${store.orderAheadHours}`,
              ]
                .filter(Boolean)
                .join(" • ")}
            </p>
          ) : null}
          {typeof store.distanceMiles === "number" ? (
            <p className="mt-1 text-xs text-secondary">
              {store.distanceMiles.toFixed(1)} miles away
            </p>
          ) : null}
          {store.healthRatingUrl ? (
            <Link
              href={store.healthRatingUrl}
              className="mt-2 inline-block text-xs font-bold text-brand underline"
            >
              Health ratings
            </Link>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => onPick(store)}
          aria-pressed={isSelected}
          className={`inline-flex h-9 w-[120px] shrink-0 items-center justify-center gap-1 rounded-full text-xs font-bold transition-colors ${
            isSelected
              ? "bg-success/10 text-success"
              : "bg-brand text-white hover:bg-brand-dark"
          }`}
        >
          {isSelected ? <Icon name="check" className="h-3.5 w-3.5" /> : null}
          {isSelected ? "Selected" : "Pick Up Here"}
        </button>
      </div>
    </li>
  );
}
