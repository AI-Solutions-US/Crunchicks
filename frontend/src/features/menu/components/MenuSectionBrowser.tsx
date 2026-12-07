"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MenuSectionNav } from "./MenuSectionNav";
import { MenuSectionBlock } from "./MenuSectionBlock";
import type { MenuSection } from "../types/menu.types";

const SCROLL_OFFSET = 120;
const SECTION_ID_PREFIX = "menu-section-";

export function MenuSectionBrowser({
  sections,
  initialSectionId,
}: {
  sections: MenuSection[];
  initialSectionId: string | null;
}) {
  const hasInitialTarget = Boolean(
    initialSectionId && sections.some((section) => section.category.id === initialSectionId),
  );
  const initialActiveId = hasInitialTarget
    ? (initialSectionId as string)
    : (sections[0]?.category.id ?? "");

  const [activeId, setActiveId] = useState(initialActiveId);
  const activeIdRef = useRef(initialActiveId);
  const pendingInitialScrollRef = useRef(hasInitialTarget);
  const scrollLockRef = useRef(false);
  const scrollTimeoutRef = useRef<number | null>(null);

  const setActive = useCallback((id: string) => {
    activeIdRef.current = id;
    setActiveId(id);
  }, []);

  const updateUrl = useCallback((id: string) => {
    if (typeof window === "undefined") return;

    const url = new URL(window.location.href);
    if (!url.pathname.startsWith("/menu/section/")) return;
    if (url.searchParams.get("sectionId") === id) return;

    url.searchParams.set("sectionId", id);
    window.history.replaceState(
      null,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, []);

  useEffect(() => {
    if (!hasInitialTarget || !initialSectionId) return;

    let cancelled = false;
    const frames: number[] = [];
    const timers: number[] = [];

    const scrollToInitial = () => {
      if (cancelled) return;

      const element = document.getElementById(
        `${SECTION_ID_PREFIX}${initialSectionId}`,
      );
      if (!element) return;

      const top =
        element.getBoundingClientRect().top + window.scrollY - SCROLL_OFFSET;

      window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
      setActive(initialSectionId);
    };

    frames.push(
      window.requestAnimationFrame(() => {
        scrollToInitial();
        frames.push(window.requestAnimationFrame(scrollToInitial));
      }),
    );
    timers.push(window.setTimeout(scrollToInitial, 150));
    timers.push(
      window.setTimeout(() => {
        scrollToInitial();
        pendingInitialScrollRef.current = false;
      }, 350),
    );

    return () => {
      cancelled = true;
      frames.forEach((frame) => window.cancelAnimationFrame(frame));
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [hasInitialTarget, initialSectionId, setActive]);

  useEffect(() => {
    let frame = 0;

    const onScroll = () => {
      if (pendingInitialScrollRef.current || scrollLockRef.current) return;
      if (frame) return;

      frame = window.requestAnimationFrame(() => {
        frame = 0;

        let current = sections[0]?.category.id ?? "";

        for (const section of sections) {
          const element = document.getElementById(
            `${SECTION_ID_PREFIX}${section.category.id}`,
          );
          if (element && element.getBoundingClientRect().top <= SCROLL_OFFSET) {
            current = section.category.id;
          }
        }

        const atBottom =
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 2;
        if (atBottom) {
          current = sections[sections.length - 1]?.category.id ?? current;
        }

        if (current && current !== activeIdRef.current) {
          setActive(current);
        }
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [sections, setActive]);

  useEffect(() => {
    if (activeId) updateUrl(activeId);
  }, [activeId, updateUrl]);

  useEffect(
    () => () => {
      if (scrollTimeoutRef.current) {
        window.clearTimeout(scrollTimeoutRef.current);
      }
    },
    [],
  );

  const scrollToSection = useCallback(
    (id: string) => {
      const element = document.getElementById(`${SECTION_ID_PREFIX}${id}`);
      if (!element) return;

      scrollLockRef.current = true;
      setActive(id);
      updateUrl(id);

      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      element.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });

      if (scrollTimeoutRef.current) {
        window.clearTimeout(scrollTimeoutRef.current);
      }
      scrollTimeoutRef.current = window.setTimeout(
        () => {
          scrollLockRef.current = false;
        },
        reduceMotion ? 0 : 700,
      );
    },
    [setActive, updateUrl],
  );

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-5 md:grid md:grid-cols-[248px_1fr] md:gap-8 md:py-6">
      <h1 className="sr-only">Menu</h1>

      <MenuSectionNav
        categories={sections.map((section) => section.category)}
        activeId={activeId}
        onSelect={scrollToSection}
      />

      <div className="mt-6 min-w-0 space-y-10 md:mt-0">
        {sections.map((section) => (
          <MenuSectionBlock key={section.category.id} section={section} />
        ))}
      </div>
    </div>
  );
}
