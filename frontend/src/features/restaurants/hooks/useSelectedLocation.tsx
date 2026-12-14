"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getDataSource } from "@/src/lib/api/dataSource";
import { getStoreDetails } from "../services/restaurantService";
import {
  clearSelectedRestaurantId,
  readSelectedRestaurantIdFromDocument,
} from "../services/selectedRestaurantCookie";
import type { StoreSummary } from "../types/restaurant.types";

type SelectedLocationState = {
  selectedStore: StoreSummary | null;
  setSelectedStore: (store: StoreSummary | null) => void;
};

const SelectedLocationContext = createContext<SelectedLocationState | null>(null);

export function SelectedLocationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [selectedStore, setSelectedStore] = useState<StoreSummary | null>(null);

  // API mode: restore the restaurant persisted in the store-context cookie so
  // the location banner matches the store used by server-rendered menus.
  useEffect(() => {
    if (getDataSource() !== "api") return;

    const restaurantId = readSelectedRestaurantIdFromDocument();
    if (!restaurantId) return;

    let cancelled = false;
    getStoreDetails(restaurantId)
      .then((store) => {
        if (cancelled) return;
        if (!store) {
          clearSelectedRestaurantId();
          return;
        }
        setSelectedStore((current) => current ?? store);
      })
      .catch(() => {
        // Leave the banner in its "Choose a Location" state; menu routes
        // surface their own API errors.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(
    () => ({ selectedStore, setSelectedStore }),
    [selectedStore],
  );

  return (
    <SelectedLocationContext.Provider value={value}>
      {children}
    </SelectedLocationContext.Provider>
  );
}

export function useSelectedLocation() {
  const context = useContext(SelectedLocationContext);
  if (!context) {
    throw new Error(
      "useSelectedLocation must be used within SelectedLocationProvider",
    );
  }
  return context;
}
