"use client";

import Link from "next/link";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { Icon } from "@/src/components/shared/Icon";
import { useCarousel } from "../hooks/useCarousel";
import type { HomeSlide } from "../types/home.types";

type HomeCarouselProps = {
  slides: HomeSlide[];
};

function slideTheme() {
  return {
    shell: "bg-[linear-gradient(105deg,#df4a1e_0%,#ef6a1f_52%,#f47b20_100%)] text-white",
    eyebrow: "text-white/85",
    copy: "text-white/90",
    legal: "text-white/70",
    button: "bg-white text-brand-deep hover:bg-cream",
  };
}

function Peek({ slide, side }: { slide: HomeSlide; side: "left" | "right" }) {
  const theme = slideTheme();

  return (
    <span
      className={`flex h-full w-full items-end overflow-hidden p-3 ${theme.shell} ${
        side === "left" ? "rounded-l-2xl" : "rounded-r-2xl"
      }`}
    >
      <FoodIllustration
        variant={slide.art}
        className={`h-[80%] w-full ${side === "left" ? "-translate-x-5" : "translate-x-5"}`}
      />
    </span>
  );
}

function SlideCopy({ slide }: { slide: HomeSlide }) {
  const theme = slideTheme();

  return (
    <div className="relative z-10 flex h-full max-w-[58%] flex-col justify-center px-5 pb-8 pt-5 sm:max-w-[55%] md:px-10 md:py-10 lg:max-w-[50%] lg:px-14">
      <p className={`text-[11px] font-bold uppercase tracking-[0.18em] md:text-sm ${theme.eyebrow}`}>
        {slide.eyebrow}
      </p>
      <h1 className="mt-1 text-[26px] font-black uppercase leading-[0.95] tracking-[-0.02em] sm:text-4xl md:mt-2 md:text-5xl lg:text-[62px]">
        {slide.title}
      </h1>
      <p className={`mt-2 hidden max-w-sm text-sm leading-5 sm:block md:mt-4 md:text-base md:leading-6 ${theme.copy}`}>
        {slide.description}
      </p>
      <Link
        href={slide.href}
        className={`mt-3 inline-flex min-h-9 w-fit items-center justify-center rounded-full px-4 text-[13px] font-bold shadow-sm transition-colors md:mt-5 md:min-h-11 md:px-6 md:text-sm ${theme.button}`}
      >
        {slide.actionLabel ?? "Order Now"}
      </Link>
      {slide.legal && (
        <p className={`mt-auto hidden max-w-sm pt-4 text-[10px] leading-4 md:block ${theme.legal}`}>
          {slide.legal}
        </p>
      )}
    </div>
  );
}

export function HomeCarousel({ slides }: HomeCarouselProps) {
  const carousel = useCarousel(slides.length);
  const slide = slides[carousel.activeIndex];
  const previousSlide = slides[(carousel.activeIndex - 1 + slides.length) % slides.length];
  const nextSlide = slides[(carousel.activeIndex + 1) % slides.length];
  const theme = slideTheme();

  return (
    <section
      className="relative"
      aria-roledescription="carousel"
      aria-label="Featured promotions"
    >
      <div className="relative mx-auto h-[264px] w-full max-w-[1600px] sm:h-[320px] md:h-[380px] lg:h-[520px]">
        <button
          type="button"
          onClick={carousel.previous}
          className="absolute inset-y-0 left-0 block w-8 overflow-hidden rounded-l-2xl md:w-[9%] lg:w-[12.5%]"
          aria-label={`Previous slide: ${previousSlide.title}`}
        >
          <Peek slide={previousSlide} side="left" />
        </button>

        <div
          className={`absolute inset-x-8 top-0 overflow-hidden rounded-2xl sm:inset-x-10 md:inset-x-[9.5%] lg:inset-x-[13%] ${theme.shell}`}
          style={{ bottom: 0 }}
        >
          <SlideCopy slide={slide} />
          <FoodIllustration
            variant={slide.art}
            className="absolute bottom-0 right-0 h-[94%] w-[58%] sm:w-[56%] md:h-full md:w-[56%] lg:w-[58%]"
          />
          {slide.badge && (
            <span
              className={`absolute right-3 top-3 max-w-[42%] text-right text-xl font-black uppercase leading-[0.9] tracking-[-0.02em] sm:text-2xl md:right-6 md:top-5 md:text-4xl lg:text-5xl ${
                slide.theme === "cream" ? "text-brand" : "text-white/95"
              }`}
            >
              {slide.badge}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={carousel.next}
          className="absolute inset-y-0 right-0 block w-8 overflow-hidden rounded-r-2xl md:w-[9%] lg:w-[12.5%]"
          aria-label={`Next slide: ${nextSlide.title}`}
        >
          <Peek slide={nextSlide} side="right" />
        </button>

        <button
          type="button"
          onClick={carousel.previous}
          className="absolute left-2 top-1/2 z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white text-primary shadow-md transition-transform hover:scale-105 md:left-[7%] md:h-11 md:w-11 lg:left-[11%]"
          aria-label="Previous slide"
        >
          <Icon name="chevron-left" className="h-5 w-5" strokeWidth={2.4} />
        </button>
        <button
          type="button"
          onClick={carousel.next}
          className="absolute right-2 top-1/2 z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white text-primary shadow-md transition-transform hover:scale-105 md:right-[7%] md:h-11 md:w-11 lg:right-[11%]"
          aria-label="Next slide"
        >
          <Icon name="chevron-right" className="h-5 w-5" strokeWidth={2.4} />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={carousel.togglePaused}
          className="grid h-7 w-7 place-items-center rounded-full bg-[#d9d4ce] text-[9px] font-black text-primary transition-colors hover:bg-[#c7c1ba]"
          aria-label={carousel.paused ? "Play automatic slideshow" : "Pause automatic slideshow"}
        >
          {carousel.paused ? "â–¶" : "II"}
        </button>
        <div className="flex items-center gap-2">
          {slides.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => carousel.select(index)}
              className={`h-2.5 rounded-full transition-all ${
                index === carousel.activeIndex
                  ? "w-2.5 bg-brand"
                  : "w-2.5 bg-[#b9b3ac] hover:bg-[#928b83]"
              }`}
              aria-label={`Go to slide ${index + 1} of ${slides.length}`}
              aria-current={index === carousel.activeIndex ? "true" : undefined}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

