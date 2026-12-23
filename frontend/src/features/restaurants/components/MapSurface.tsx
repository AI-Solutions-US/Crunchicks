import { Icon } from "@/src/components/shared/Icon";
import type { LatLng, StoreSummary } from "../types/restaurant.types";

type MapSurfaceProps = {
  stores: StoreSummary[];
  selectedId?: string;
  onSelect: (store: StoreSummary) => void;
};

type PinnedStore = StoreSummary & LatLng;

/** Restaurants without coordinates are listed but not pinned. */
function isPinned(store: StoreSummary): store is PinnedStore {
  return store.latitude !== null && store.longitude !== null;
}

/** Degrees the map covers at least, about a mile, so shops in one city spread out. */
const MIN_SPAN = 0.02;

/** Fits the values around their middle, between `from` and `to` percent. */
function scale(values: number[], from: number, to: number) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = Math.max(high - low, MIN_SPAN);
  return (value: number) => (from + to) / 2 + ((value - (low + high) / 2) / span) * (to - from);
}

export function MapSurface({ stores, selectedId, onSelect }: MapSurfaceProps) {
  const pinned = stores.filter(isPinned);
  const x = scale(pinned.map((store) => store.longitude), 20, 80);
  // Below the search field, and north is up.
  const y = scale(pinned.map((store) => -store.latitude), 25, 75);

  return (
    <div
      className="absolute inset-0 overflow-hidden bg-surface"
      aria-label="Map of restaurants"
    >
      <div className="absolute inset-0 opacity-60 [background-image:linear-gradient(90deg,rgba(255,255,255,.95)_1px,transparent_1px),linear-gradient(rgba(255,255,255,.95)_1px,transparent_1px)] [background-size:58px_48px]" />
      <div className="absolute left-[-8%] top-[18%] h-3 w-[120%] -rotate-6 bg-white/90" />
      <div className="absolute left-[-8%] top-[58%] h-3 w-[120%] rotate-3 bg-white/90" />
      <div className="absolute left-[28%] top-[-10%] h-[120%] w-3 rotate-12 bg-white/90" />
      <div className="absolute left-[68%] top-[-10%] h-[120%] w-3 -rotate-6 bg-white/90" />
      <div className="absolute bottom-[12%] left-[10%] h-[16%] w-[26%] rounded-lg bg-border" />

      {pinned.map((store) => {
        const isSelected = selectedId === store.id;
        return (
          <button
            key={store.id}
            type="button"
            style={{ left: `${x(store.longitude)}%`, top: `${y(-store.latitude)}%` }}
            onClick={() => onSelect(store)}
            aria-label={`${store.addressLine}, select ${store.name} on the map`}
            aria-pressed={isSelected}
            className={`absolute z-10 -translate-x-1/2 -translate-y-full rounded-full border-2 border-white px-2 py-1 text-[11px] font-bold shadow-md transition-transform hover:scale-105 focus-visible:scale-105 ${
              isSelected
                ? "bg-primary text-white"
                : "bg-white text-primary hover:bg-cream"
            }`}
          >
            <span className="flex items-center gap-1">
              {isSelected ? <Icon name="check" className="h-3 w-3" /> : null}
              {store.addressLine}
            </span>
          </button>
        );
      })}
    </div>
  );
}
