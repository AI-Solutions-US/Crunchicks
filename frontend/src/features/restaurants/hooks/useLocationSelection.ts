"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getDataSource } from "@/src/lib/api/dataSource";
import { MANHATTAN_CENTER } from "../data/mockRestaurants";
import {
  getNearbyStores,
  getRestaurants,
  searchLocations,
} from "../services/restaurantService";
import type {
  FulfillmentMode,
  GeocodeSuggestion,
  LatLng,
  StoreSummary,
} from "../types/restaurant.types";

const API_SEARCH_DEBOUNCE_MS = 250;

export function useLocationSelection(initialMode: FulfillmentMode = "pickup") {
  const isApiMode = getDataSource() === "api";
  const [mode, setMode] = useState<FulfillmentMode>(initialMode);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([]);
  const [results, setResults] = useState<StoreSummary[]>([]);
  const [selected, setSelected] = useState<StoreSummary | null>(null);
  const [usedMockLocation, setUsedMockLocation] = useState(false);
  const [listView, setListView] = useState(false);
  const [activeCenter, setActiveCenter] = useState<LatLng>(MANHATTAN_CENTER);
  // API mode only: restaurant text search state.
  const [listAllRestaurants, setListAllRestaurants] = useState(false);
  const [searchToken, setSearchToken] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Mock mode: geocoder-style suggestions from fixtures.
  useEffect(() => {
    if (isApiMode) return;

    const normalized = query.trim();
    const timeout = window.setTimeout(() => {
      if (!normalized) {
        setSuggestions([]);
        return;
      }

      void searchLocations(normalized).then(setSuggestions);
    }, 150);

    return () => window.clearTimeout(timeout);
  }, [isApiMode, query]);

  // API mode: no geocoder is approved, so the query searches restaurants by
  // name, address, city, state, or ZIP for the selected fulfillment mode.
  useEffect(() => {
    if (!isApiMode) return;

    let cancelled = false;
    const normalized = query.trim();
    const timeout = window.setTimeout(() => {
      if (!normalized && !listAllRestaurants) {
        setResults([]);
        setError(null);
        return;
      }

      setLoading(true);
      getRestaurants(normalized, undefined, mode)
        .then((stores) => {
          if (cancelled) return;
          setResults(stores);
          setError(null);
        })
        .catch(() => {
          if (cancelled) return;
          setResults([]);
          setError("We couldn't load restaurants. Please try again.");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, API_SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [isApiMode, listAllRestaurants, mode, query, searchToken]);

  const chooseSuggestion = useCallback(async (suggestion: GeocodeSuggestion) => {
    setQuery(suggestion.label);
    setSuggestions([]);
    setUsedMockLocation(false);
    setActiveCenter(suggestion.center);
    const nearby = await getNearbyStores(suggestion.center);
    setResults(nearby);
  }, []);

  const useMockLocation = useCallback(async () => {
    setSuggestions([]);
    setUsedMockLocation(true);

    if (isApiMode) {
      // No device location is requested and no coordinates are fabricated:
      // list restaurants for the mode without distances.
      setQuery("");
      setListAllRestaurants(true);
      setSearchToken((token) => token + 1);
      return;
    }

    setQuery("Nearby locations");
    setActiveCenter(MANHATTAN_CENTER);
    const nearby = await getNearbyStores(MANHATTAN_CENTER);
    setResults(nearby);
  }, [isApiMode]);

  /** API mode: run (or re-run) the restaurant search immediately. */
  const searchNow = useCallback(() => {
    if (!query.trim()) setListAllRestaurants(true);
    setSearchToken((token) => token + 1);
  }, [query]);

  const visibleResults = useMemo(
    () => results.filter((store) => store.fulfillment.includes(mode)),
    [mode, results],
  );

  return {
    activeCenter,
    error,
    isApiMode,
    listView,
    loading,
    mode,
    query,
    results: visibleResults,
    searchNow,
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
