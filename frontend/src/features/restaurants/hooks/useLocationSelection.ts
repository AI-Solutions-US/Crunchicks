"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { MANHATTAN_CENTER } from "../data/mockRestaurants";
import {
  getNearbyStores,
  searchLocations,
} from "../services/restaurantService";
import type {
  FulfillmentMode,
  GeocodeSuggestion,
  LatLng,
  StoreSummary,
} from "../types/restaurant.types";

export function useLocationSelection(initialMode: FulfillmentMode = "pickup") {
  const [mode, setMode] = useState<FulfillmentMode>(initialMode);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([]);
  const [results, setResults] = useState<StoreSummary[]>([]);
  const [selected, setSelected] = useState<StoreSummary | null>(null);
  const [usedMockLocation, setUsedMockLocation] = useState(false);
  const [listView, setListView] = useState(false);
  const [activeCenter, setActiveCenter] = useState<LatLng>(MANHATTAN_CENTER);

  useEffect(() => {
    const normalized = query.trim();
    const timeout = window.setTimeout(() => {
      if (!normalized) {
        setSuggestions([]);
        return;
      }

      void searchLocations(normalized).then(setSuggestions);
    }, 150);

    return () => window.clearTimeout(timeout);
  }, [query]);

  const chooseSuggestion = useCallback(async (suggestion: GeocodeSuggestion) => {
    setQuery(suggestion.label);
    setSuggestions([]);
    setUsedMockLocation(false);
    setActiveCenter(suggestion.center);
    const nearby = await getNearbyStores(suggestion.center);
    setResults(nearby);
  }, []);

  const useMockLocation = useCallback(async () => {
    setQuery("Nearby locations");
    setSuggestions([]);
    setUsedMockLocation(true);
    setActiveCenter(MANHATTAN_CENTER);
    const nearby = await getNearbyStores(MANHATTAN_CENTER);
    setResults(nearby);
  }, []);

  const visibleResults = useMemo(
    () => results.filter((store) => store.fulfillment.includes(mode)),
    [mode, results],
  );

  return {
    activeCenter,
    listView,
    mode,
    query,
    results: visibleResults,
    selected,
    setListView,
    setMode,
    setQuery,
    setSelected,
    chooseSuggestion,
    suggestions,
    useMockLocation,
    usedMockLocation,
  };
}
