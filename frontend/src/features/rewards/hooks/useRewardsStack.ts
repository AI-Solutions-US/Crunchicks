"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const desktopStickyLine = 300;
const mobileStickyLine = 220;

export function useRewardsStack(count: number) {
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const registerItem = useCallback(
    (index: number) => (node: HTMLDivElement | null) => {
      itemRefs.current[index] = node;
    },
    [],
  );

  useEffect(() => {
    let frame = 0;

    function updateActiveIndex() {
      frame = 0;
      const line =
        typeof window === "undefined"
          ? desktopStickyLine
          : window.innerWidth < 768
            ? mobileStickyLine
            : desktopStickyLine;

      let nextIndex = 0;
      itemRefs.current.forEach((node, index) => {
        if (node && node.getBoundingClientRect().top <= line) {
          nextIndex = index;
        }
      });

      setActiveIndex(nextIndex);
    }

    function scheduleUpdate() {
      if (frame === 0) {
        frame = window.requestAnimationFrame(updateActiveIndex);
      }
    }

    updateActiveIndex();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [count]);

  return { activeIndex, registerItem };
}
