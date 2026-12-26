"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const AUTOPLAY_INTERVAL_MS = 6000;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
}

function getReducedMotion() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getServerReducedMotion() {
  return false;
}

export function useCarousel(length: number, hold = false) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [manualPause, setManualPause] = useState<boolean | null>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerReducedMotion,
  );
  const paused = manualPause ?? reducedMotion;

  useEffect(() => {
    if (paused || hold || length < 2) return;

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % length);
    }, AUTOPLAY_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [length, paused, hold]);

  function previous() {
    setActiveIndex((current) => (current - 1 + length) % length);
  }

  function next() {
    setActiveIndex((current) => (current + 1) % length);
  }

  function select(index: number) {
    setActiveIndex(index);
  }

  function togglePaused() {
    setManualPause((current) => !(current ?? reducedMotion));
  }

  return {
    activeIndex,
    paused,
    previous,
    next,
    select,
    togglePaused,
  };
}
