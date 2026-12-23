"use client";

import { useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/src/components/shared/Icon";
import { Input } from "@/src/components/ui/Input";
import { useSharedCart } from "@/src/features/cart/hooks/useCart";
import { MapSurface } from "./MapSurface";
import { RestaurantResultCard } from "./RestaurantResultCard";
import { useLocationSelection } from "../hooks/useLocationSelection";
import { useSelectedLocation } from "../hooks/useSelectedLocation";
import { persistSelectedRestaurantId } from "../services/selectedRestaurantCookie";
import {
  offeredFulfillmentModes,
  type FulfillmentMode,
  type StoreSummary,
} from "../types/restaurant.types";

type LocationSelectorProps = {
  callbackUrl?: string;
  initialMode?: FulfillmentMode;
};

const focusableSelector =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function LocationSelector({
  callbackUrl,
  initialMode = "pickup",
}: LocationSelectorProps) {
  const location = useLocationSelection(initialMode);
  const router = useRouter();
  const { setSelectedStore } = useSelectedLocation();
  const { setFulfillmentMode } = useSharedCart();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const destination = callbackUrl ?? "/menu";

  const close = useCallback(() => {
    router.push(destination);
  }, [destination, router]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }

      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(focusableSelector),
      ).filter((element) => element.offsetParent !== null);
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [close]);

  function pickStore(store: StoreSummary) {
    location.setSelected(store);
    setSelectedStore(store);
    setFulfillmentMode(location.mode);
    if (location.isApiMode) {
      // Server-rendered menu routes read this cookie to request the
      // store-scoped menu. Set it before navigating so the next render sees it.
      persistSelectedRestaurantId(store.id);
      // Menu payloads already in the client router cache were rendered for
      // the previous (or no) store; invalidate them so the cookie applies.
      router.refresh();
    }
    router.push(destination);
  }

  return (
    <div className="fixed inset-0 z-[65] flex items-end justify-center bg-[rgba(98,96,96,0.6)] backdrop-blur-[2px] md:items-center md:p-6">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-dialog-title"
        tabIndex={-1}
        className="flex h-[98vh] max-h-[98vh] w-full max-w-[880px] flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl md:h-[855px] md:max-h-[95vh] md:rounded-2xl"
      >
        <div className="relative shrink-0 border-b border-border px-5 py-4 text-center">
          <h1
            id="location-dialog-title"
            className="text-xl font-bold text-primary"
          >
            Find a Location
          </h1>
          <p className="mt-1 text-xs text-secondary">
            Pickup only for now. Prices can differ between restaurants.
          </p>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={close}
            aria-label="Close location finder"
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-lg text-primary transition-colors hover:bg-surface"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
          {offeredFulfillmentModes.length > 1 ? (
          <div
            className="mx-auto mt-3 grid w-full max-w-[420px] grid-cols-2 rounded-full bg-surface p-1"
            role="group"
            aria-label="Fulfillment mode"
          >
            {offeredFulfillmentModes.map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => location.setMode(mode)}
                aria-pressed={location.mode === mode}
                className={`min-h-9 rounded-full text-sm font-bold transition-colors ${
                  location.mode === mode
                    ? "bg-white text-brand shadow-sm"
                    : "text-secondary"
                }`}
              >
                {mode === "pickup" ? "Pick Up" : "Delivery"}
              </button>
            ))}
          </div>
          ) : null}
        </div>

        <div className="grid min-h-0 flex-1 md:grid-cols-[minmax(0,1fr)_376px]">
          <div
            className={`relative min-h-[360px] md:min-h-0 ${
              location.listView ? "hidden md:block" : "block"
            }`}
          >
            <MapSurface
              stores={location.results}
              selectedId={location.selected?.id}
              onSelect={location.setSelected}
            />

            <div className="absolute inset-x-4 top-4 z-20">
              <div className="relative">
                <Icon
                  name="search"
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary"
                />
                <Input
                  value={location.query}
                  onChange={(event) => location.setQuery(event.target.value)}
                  onFocus={(event) => event.currentTarget.select()}
                  placeholder={
                    location.isApiMode
                      ? "Search by restaurant, city, or ZIP"
                      : "Search for a location"
                  }
                  aria-label={
                    location.isApiMode
                      ? "Search restaurants by name, address, city, or ZIP"
                      : "Search for a location"
                  }
                  className="h-12 border-white bg-white pl-11 pr-12 shadow-md"
                />
                <button
                  type="button"
                  aria-label="Search location"
                  onClick={() => {
                    if (location.isApiMode) {
                      location.searchNow();
                      return;
                    }
                    if (location.suggestions.length > 0) {
                      void location.chooseSuggestion(location.suggestions[0]);
                      return;
                    }
                    void location.useMockLocation();
                  }}
                  className="absolute right-1 top-1 grid h-10 w-10 place-items-center rounded-lg text-primary transition-colors hover:bg-surface"
                >
                  <Icon name="search" className="h-4 w-4" />
                </button>
              </div>

              {location.suggestions.length > 0 ? (
                <ul className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-border bg-white shadow-lg">
                  {location.suggestions.map((suggestion) => (
                    <li key={suggestion.id}>
                      <button
                        type="button"
                        onClick={() => void location.chooseSuggestion(suggestion)}
                        className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm text-primary transition-colors hover:bg-surface"
                      >
                        <Icon name="search" className="h-4 w-4 shrink-0 text-secondary" />
                        {suggestion.label}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => void location.useMockLocation()}
              aria-label={location.isApiMode ? "Show all restaurants" : "Near me"}
              className="absolute bottom-4 right-4 z-20 grid h-12 w-12 place-items-center rounded-full bg-white text-brand shadow-lg transition-transform hover:scale-105"
            >
              <Icon name="target" className="h-5 w-5" />
            </button>

            {location.usedMockLocation ? (
              <p
                role="status"
                className="absolute inset-x-4 bottom-20 z-20 rounded-md bg-white/95 px-3 py-2 text-xs text-secondary shadow md:bottom-4 md:right-auto md:max-w-[240px]"
              >
                {location.isApiMode
                  ? "Showing all restaurants. Your location is not used, so distances are not shown."
                  : "Showing restaurants near the city center. Your location is not used."}
              </p>
            ) : null}

            <button
              type="button"
              onClick={() => location.setListView(true)}
              className="absolute bottom-4 left-1/2 z-20 min-h-11 -translate-x-1/2 rounded-full bg-white px-5 text-sm font-bold text-primary shadow md:hidden"
            >
              List View
            </button>
          </div>

          <div
            className={`min-h-0 overflow-y-auto border-t border-border bg-surface p-4 md:border-l md:border-t-0 ${
              location.listView ? "block" : "hidden md:block"
            }`}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-secondary">
                {location.isApiMode ? "Restaurants" : "Nearby locations"}
              </h2>
              <span className="text-xs text-secondary" aria-live="polite">
                {location.loading ? "Searching…" : `${location.results.length} found`}
              </span>
              {location.listView ? (
                <button
                  type="button"
                  onClick={() => location.setListView(false)}
                  className="text-xs font-bold text-brand underline md:hidden"
                >
                  Map View
                </button>
              ) : null}
            </div>

            {location.error ? (
              <div
                role="alert"
                className="rounded-lg border border-border bg-white px-5 py-10 text-center"
              >
                <Icon name="location" className="mx-auto h-7 w-7 text-brand" />
                <h3 className="mt-3 font-bold text-primary">
                  Restaurants unavailable
                </h3>
                <p className="mt-2 text-sm leading-6 text-secondary">
                  {location.error}
                </p>
                <button
                  type="button"
                  onClick={location.searchNow}
                  className="mt-4 min-h-10 rounded-full bg-brand px-5 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
                >
                  Try again
                </button>
              </div>
            ) : location.isApiMode && location.results.length === 0 ? (
              <div className="rounded-lg border border-border bg-white px-5 py-10 text-center">
                <Icon name="location" className="mx-auto h-7 w-7 text-brand" />
                <h3 className="mt-3 font-bold text-primary">
                  {location.query.trim() || location.usedMockLocation
                    ? "No Restaurants Found"
                    : "Find a Restaurant"}
                </h3>
                <p className="mt-2 text-sm leading-6 text-secondary">
                  {location.query.trim() || location.usedMockLocation
                    ? `No restaurants matched your search. Try a different name, city, or ZIP code.`
                    : "Search by restaurant name, street, city, or ZIP code, or tap the target button to list all restaurants."}
                </p>
              </div>
            ) : location.results.length === 0 ? (
              <div className="rounded-lg border border-border bg-white px-5 py-10 text-center">
                <Icon name="location" className="mx-auto h-7 w-7 text-brand" />
                <h3 className="mt-3 font-bold text-primary">
                  No Nearby Locations
                </h3>
                <p className="mt-2 text-sm leading-6 text-secondary">
                  No nearby locations were found. Try entering a new address or
                  city by tapping the magnifying glass.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {location.results.map((store) => (
                  <RestaurantResultCard
                    key={store.id}
                    store={store}
                    isSelected={location.selected?.id === store.id}
                    onPick={pickStore}
                  />
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
