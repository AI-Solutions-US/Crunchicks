import { Icon } from "@/src/components/shared/Icon";
import type { StoreSummary } from "../types/restaurant.types";

type MapSurfaceProps = {
  stores: StoreSummary[];
  selectedId?: string;
  onSelect: (store: StoreSummary) => void;
};

function pinPosition(store: StoreSummary & { latitude: number; longitude: number }) {
  const x = ((store.longitude + 74.02) / 0.24) * 100;
  const y = ((40.83 - store.latitude) / 0.13) * 100;

  return {
    left: `${Math.min(92, Math.max(8, x))}%`,
    top: `${Math.min(90, Math.max(10, y))}%`,
  };
}

export function MapSurface({ stores, selectedId, onSelect }: MapSurfaceProps) {
  return (
    <div
      className="absolute inset-0 overflow-hidden bg-[#eef1ec]"
      aria-label="Mock map of nearby restaurants"
    >
      <div className="absolute inset-0 opacity-60 [background-image:linear-gradient(90deg,rgba(255,255,255,.95)_1px,transparent_1px),linear-gradient(rgba(255,255,255,.95)_1px,transparent_1px)] [background-size:58px_48px]" />
      <div className="absolute left-[-8%] top-[18%] h-3 w-[120%] -rotate-6 bg-white/90" />
      <div className="absolute left-[-8%] top-[58%] h-3 w-[120%] rotate-3 bg-white/90" />
      <div className="absolute left-[28%] top-[-10%] h-[120%] w-3 rotate-12 bg-white/90" />
      <div className="absolute left-[68%] top-[-10%] h-[120%] w-3 -rotate-6 bg-white/90" />
      <div className="absolute bottom-[12%] left-[10%] h-[16%] w-[26%] rounded-lg bg-[#dbe7d5]" />

      {stores.map((store) => {
        // Restaurants without API coordinates are listed but not pinned.
        if (store.latitude === null || store.longitude === null) return null;
        const pinnedStore = {
          ...store,
          latitude: store.latitude,
          longitude: store.longitude,
        };
        const isSelected = selectedId === store.id;
        return (
          <button
            key={store.id}
            type="button"
            style={pinPosition(pinnedStore)}
            onClick={() => onSelect(store)}
            aria-label={`Select ${store.name} on map`}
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
