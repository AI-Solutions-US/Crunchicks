"use client";

import { useEffect, useState } from "react";

export function useCarousel(length: number) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || length < 2) return;

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % length);
    }, 6000);

    return () => window.clearInterval(timer);
  }, [length, paused]);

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
    setPaused((current) => !current);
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
