"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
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
