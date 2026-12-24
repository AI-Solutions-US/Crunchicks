"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { DishPicture } from "@/src/components/shared/DishPicture";
import { Icon } from "@/src/components/shared/Icon";
import type { MenuCategory } from "../types/menu.types";

type MenuSectionNavProps = {
  categories: MenuCategory[];
  activeId: string;
  onSelect: (categoryId: string) => void;
};

export function MenuSectionNav({
  categories,
  activeId,
  onSelect,
}: MenuSectionNavProps) {
  const mobileNavRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = mobileNavRef.current;
    if (!nav) return;

    const activeButton = nav.querySelector<HTMLButtonElement>(
      'button[aria-current="true"]',
    );
    if (!activeButton) return;

    const target =
      activeButton.offsetLeft -
      nav.clientWidth / 2 +
      activeButton.clientWidth / 2;

    nav.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
  }, [activeId]);

  return (
    <>
      <aside className="hidden md:block">
        <div className="sticky top-28">
          <Link
            href="/menu"
            className="mb-3 inline-flex items-center gap-2 px-2 text-base font-bold text-primary transition-colors hover:text-brand"
          >
            <Icon name="chevron-left" className="h-4 w-4" />
            Full Menu
          </Link>

          <nav className="grid gap-2" aria-label="Menu categories">
            {categories.map((category) => {
              const isActive = category.id === activeId;

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => onSelect(category.id)}
                  aria-current={isActive ? "true" : undefined}
                  aria-controls={`menu-section-${category.id}`}
                  className={`flex min-h-11 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm font-bold transition-colors ${
                    isActive
                      ? "bg-primary text-white"
                      : "text-primary hover:bg-white"
                  }`}
                >
                  <DishPicture
                    photo={category.photo}
                    sizes="5rem"
                    variant={category.art}
                    className="rounded h-10 w-12 shrink-0 bg-transparent"
                  />
                  <span className="leading-5">{category.name}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      <div className="contents md:hidden">
        <Link
          href="/menu"
          className="inline-flex items-center gap-2 text-sm font-bold text-brand"
        >
          <Icon name="chevron-left" className="h-4 w-4" />
          Full Menu
        </Link>

        <nav
          ref={mobileNavRef}
          className="hide-scrollbar sticky top-16 z-30 -mx-4 mt-3 flex gap-1 overflow-x-auto border-b border-border bg-surface px-4"
          aria-label="Menu categories"
        >
          {categories.map((category) => {
            const isActive = category.id === activeId;

            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelect(category.id)}
                aria-current={isActive ? "true" : undefined}
                aria-controls={`menu-section-${category.id}`}
                className={`shrink-0 border-b-[3px] px-3 py-2 text-sm font-bold transition-colors ${
                  isActive
                    ? "border-brand text-brand"
                    : "border-transparent text-secondary hover:text-primary"
                }`}
              >
                {category.name}
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
}
