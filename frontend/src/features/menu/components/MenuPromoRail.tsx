"use client";

import Link from "next/link";
import { useRef } from "react";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { Icon } from "@/src/components/shared/Icon";
import type { MenuPromotion } from "../types/menu.types";

export function MenuPromoRail({ promotions }: { promotions: MenuPromotion[] }) {
  const railRef = useRef<HTMLDivElement>(null);

  function scroll(direction: -1 | 1) {
    railRef.current?.scrollBy({ left: direction * 360, behavior: "smooth" });
  }

  return (
    <section className="relative mx-auto max-w-[1240px] px-4 py-4 md:py-5" aria-label="Menu promotions">
      <div className="relative">
        <div
          ref={railRef}
          className="hide-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-0 md:scroll-px-16 md:px-16"
        >
          {promotions.map((promotion) => (
            <Link
              key={promotion.id}
              href={promotion.href}
              className="flex min-h-[106px] w-[83vw] shrink-0 snap-start overflow-hidden rounded-lg bg-white shadow-[0_1px_4px_rgba(32,22,14,.12)] transition-shadow hover:shadow-md sm:w-[360px] md:w-[calc(50%-8px)]"
            >
              <div className="flex flex-1 flex-col justify-center px-5 py-4">
                <h3 className="text-lg font-bold leading-6 text-primary">
                  {promotion.title}
                </h3>
                <p className="mt-1 text-sm leading-5 text-secondary">
                  {promotion.description}
                </p>
              </div>
              <FoodIllustration
                variant={promotion.art}
                className="h-auto w-[42%] min-h-[106px] shrink-0 bg-white [&_svg]:scale-125"
              />
            </Link>
          ))}
        </div>

        <button
          type="button"
          onClick={() => scroll(-1)}
          className="absolute left-0 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-border bg-white text-secondary shadow-sm hover:text-brand lg:grid"
          aria-label="Previous menu promotion"
        >
          <Icon name="chevron-left" className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => scroll(1)}
          className="absolute right-0 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-border bg-white text-secondary shadow-sm hover:text-brand lg:grid"
          aria-label="Next menu promotion"
        >
          <Icon name="chevron-right" className="h-5 w-5" />
        </button>
      </div>
    </section>
  );
}
