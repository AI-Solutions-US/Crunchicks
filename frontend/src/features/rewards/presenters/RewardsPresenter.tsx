"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { Icon } from "@/src/components/shared/Icon";
import { SignupTrigger } from "@/src/features/signup/components/SignupTrigger";
import type {
  RewardFreebie,
  RewardsFaq,
  RewardsFaqCategory,
} from "../types/rewards.types";

type Props = {
  pointsPerDollar: number;
  /** Leave out when nothing is given away. */
  freebies?: RewardFreebie[];
  faqs: RewardsFaq[];
  /** Under the headline: sign-up, or a greeting. */
  heroActions: ReactNode;
  /** The `#rewards` section. */
  children: ReactNode;
};

const subnav = [
  { label: "Freebies", href: "#freebies" },
  { label: "Rewards", href: "#rewards" },
  { label: "How it Works", href: "#how-it-works" },
  { label: "FAQ", href: "#faq" },
];

const faqCategories: RewardsFaqCategory[] = [
  "General",
  "Earning",
  "Point Balances",
  "Redemptions",
];

const heroCoins = [
  { id: "coin-1", start: "-11px", endY: "50px", opacity: 0.75, rotate: "18deg", className: "left-[10%] top-[28%] h-11 w-11 md:left-[18%]" },
  { id: "coin-2", start: "0px", endY: "34px", opacity: 0.3, rotate: "-12deg", className: "left-[24%] top-[14%] h-8 w-8 md:left-[31%]" },
  { id: "coin-3", start: "-50px", endY: "27px", opacity: 0.75, rotate: "26deg", className: "right-[18%] top-[20%] h-10 w-10" },
  { id: "coin-4", start: "-88px", endY: "27px", opacity: 0.75, rotate: "-22deg", className: "right-[8%] top-[34%] h-12 w-12" },
  { id: "coin-5", start: "-34px", endY: "65px", opacity: 0.3, rotate: "14deg", className: "right-[30%] top-[62%] h-7 w-7" },
];

function faqId(category: RewardsFaqCategory) {
  return category.toLowerCase().replace(/\s+/g, "-");
}

function FreebieCard({ freebie }: { freebie: RewardFreebie }) {
  return (
    <div className="flex h-full w-full items-center gap-3 rounded-lg bg-white p-3 text-center shadow-[0_1px_5px_rgba(32,22,14,.08)] md:text-left">
      <FoodIllustration
        variant={freebie.art}
        className="h-20 w-[110px] shrink-0 bg-white"
      />
      <div>
        <p className="text-sm font-bold leading-5 text-primary">{freebie.title}</p>
        <span className="mt-2 inline-flex rounded-full bg-sun px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em] text-primary">
          Free
        </span>
      </div>
    </div>
  );
}

export function RewardsPresenter({
  pointsPerDollar,
  freebies = [],
  faqs,
  heroActions,
  children,
}: Props) {
  const [activeFreebie, setActiveFreebie] = useState(0);
  const [activeFaqCategory, setActiveFaqCategory] =
    useState<RewardsFaqCategory>("General");
  const rate = `${pointsPerDollar} ${pointsPerDollar === 1 ? "point" : "points"}`;

  const visibleFaqs = faqs.filter(
    (faq) => faq.category === activeFaqCategory,
  );

  return (
    <div className="bg-cream">
      <nav
        className="border-b border-cream-deep bg-cream"
        aria-label="Rewards sections"
      >
        <div className="mx-auto flex max-w-[1120px] items-center justify-start gap-7 overflow-x-auto px-4 md:justify-center">
          {subnav.filter((item) => item.href !== "#freebies" || freebies.length > 0).map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="shrink-0 border-b-[3px] border-transparent py-3.5 text-sm font-bold text-primary transition-colors hover:border-brand hover:text-brand"
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>

      <section
        className="relative flex min-h-[520px] items-center overflow-hidden bg-brand text-white md:min-h-[640px] lg:min-h-[794px]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full border-[28px] border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {heroCoins.map((coin, index) => (
            <span
              key={coin.id}
              className={`rewards-animate-coin absolute grid place-items-center rounded-full border-4 border-white/70 bg-sun text-xs font-bold text-wood shadow-lg ${coin.className}`}
              style={
                {
                  "--coin-start": coin.start,
                  "--coin-end-y": coin.endY,
                  "--coin-end-opacity": coin.opacity,
                  "--coin-rotation": coin.rotate,
                  animationDelay: `${60 + index * 55}ms`,
                } as CSSProperties
              }
            >
              ★
            </span>
          ))}
        </div>
        <div className="relative mx-auto grid w-full max-w-[1200px] items-center gap-8 px-5 py-16 md:grid-cols-[1.1fr_0.9fr] md:px-8 md:py-20">
          <div>
            <p className="rewards-animate-heading font-script text-5xl leading-none text-white">
              Rewards
            </p>
            <h1 className="rewards-animate-heading mt-3 max-w-xl text-4xl font-bold leading-[1.08] md:text-5xl lg:text-[56px]">
              Get more of the food you love for FREE
            </h1>
            <p
              className="rewards-animate-support mt-3 max-w-lg text-lg leading-7 text-white"
              style={{ animationDelay: "120ms" }}
            >
              Earn {rate} for every $1 you spend
            </p>

            {heroActions}
          </div>

          <div className="relative hidden min-h-[320px] items-center justify-center md:flex md:min-h-[420px] lg:min-h-[520px]">
            <div className="absolute h-64 w-64 rounded-full border-[18px] border-white/15 lg:h-80 lg:w-80" />
            <FoodIllustration
              variant="hero"
              className="relative z-10 h-[300px] w-full max-w-[420px] md:h-[400px] lg:h-[480px]"
            />
          </div>
        </div>
      </section>

      {freebies.length > 0 ? (
        <section id="freebies" className="scroll-mt-28 bg-cream px-4 py-10">
          <div className="mx-auto max-w-[1120px] text-center">
            <p className="font-script text-4xl leading-none text-brand">Freebies</p>
            <h2 className="mt-2 text-2xl font-bold text-primary md:text-[28px]">
              Feeling the love? Us too!
            </h2>
            <p className="mt-2 text-sm text-secondary">
              FREE treat on us now with a $5 minimum purchase.
            </p>

            <div className="mx-auto mt-7 hidden w-full max-w-[620px] flex-col gap-3 md:flex">
              {freebies.map((freebie) => (
                <FreebieCard key={freebie.id} freebie={freebie} />
              ))}
            </div>

            <div className="mx-auto mt-7 max-w-[420px] md:hidden">
              <div className="overflow-hidden rounded-lg">
                <div
                  className="flex transition-transform duration-300 ease-out"
                  style={{ transform: `translateX(-${activeFreebie * 100}%)` }}
                >
                  {freebies.map((freebie) => (
                    <div key={freebie.id} className="w-full shrink-0 px-1">
                      <FreebieCard freebie={freebie} />
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setActiveFreebie((current) =>
                      current === 0 ? freebies.length - 1 : current - 1,
                    )
                  }
                  aria-label="Previous slide"
                  className="grid h-9 w-9 place-items-center rounded-full border border-border bg-white text-primary"
                >
                  <Icon name="chevron-left" className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-2">
                  {freebies.map((freebie, index) => (
                    <button
                      key={freebie.id}
                      type="button"
                      onClick={() => setActiveFreebie(index)}
                      aria-label={`Show slide ${index + 1} of ${freebies.length}`}
                      aria-current={activeFreebie === index}
                      className={`h-2.5 rounded-full transition-all ${
                        activeFreebie === index
                          ? "w-6 bg-brand"
                          : "w-2.5 bg-border"
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setActiveFreebie((current) =>
                      current === freebies.length - 1 ? 0 : current + 1,
                    )
                  }
                  aria-label="Next slide"
                  className="grid h-9 w-9 place-items-center rounded-full border border-border bg-white text-primary"
                >
                  <Icon name="chevron-right" className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-xs font-bold text-secondary" aria-hidden="true">
                {activeFreebie + 1} of {freebies.length}
              </p>
              <p className="sr-only" aria-live="polite">
                Showing slide {activeFreebie + 1} of {freebies.length}
              </p>
            </div>

            <Link
              href="/menu"
              className="mt-7 inline-flex min-h-11 items-center rounded-full bg-brand px-8 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
            >
              Order Now
            </Link>
          </div>
        </section>
      ) : null}

      <section
        id="how-it-works"
        className="scroll-mt-28 bg-brand px-4 py-12 text-white"
      >
        <div className="mx-auto grid max-w-[1120px] items-center gap-8 md:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="font-script text-4xl leading-none text-white">
              How it works
            </p>
            <h2 className="mt-2 text-3xl font-bold md:text-[40px]">$1 = {rate}</h2>
            <p className="mt-2 text-lg font-bold">Dig in and let the rewards roll in!</p>
            <p className="mt-3 max-w-md text-sm leading-6 text-white">
              Earn points on eligible purchases, then redeem them for free sides,
              sandwiches, chicken and more.
            </p>
            <SignupTrigger className="mt-5 inline-flex min-h-11 items-center rounded-full bg-white px-7 text-sm font-bold text-brand transition-colors hover:bg-cream">
              Sign Up
            </SignupTrigger>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col items-center rounded-lg bg-white p-3 text-center">
              <FoodIllustration
                variant="biscuit"
                className="h-24 w-full bg-white"
              />
              <p className="text-sm font-bold text-primary">A $10 order</p>
              <p className="text-xs font-bold text-success">+ {10 * pointsPerDollar} points</p>
            </div>
            <div className="flex flex-col items-center rounded-lg bg-white p-3 text-center">
              <FoodIllustration
                variant="fries"
                className="h-24 w-full bg-white"
              />
              <p className="text-sm font-bold text-primary">A $25 order</p>
              <p className="text-xs font-bold text-success">+ {25 * pointsPerDollar} points</p>
            </div>
          </div>
        </div>

        <ol className="mx-auto mt-9 grid max-w-[1120px] gap-3 md:grid-cols-3">
          {[
            ["01", "Join", "Create a rewards account to start earning."],
            ["02", "Earn", `Collect ${rate} for every $1 you spend.`],
            ["03", "Redeem", "Trade points for free menu favorites."],
          ].map(([step, title, description]) => (
            <li
              key={step}
              className="rounded-lg bg-brand-dark p-4"
            >
              <p className="text-xs font-bold tracking-[0.16em] text-white">
                {step}
              </p>
              <h3 className="mt-1 text-lg font-bold">{title}</h3>
              <p className="mt-1 text-sm leading-5 text-white">{description}</p>
            </li>
          ))}
        </ol>
      </section>

      {children}

      <section id="faq" className="scroll-mt-28 bg-white px-4 py-10">
        <div className="mx-auto max-w-[820px]">
          <h2 className="text-2xl font-bold text-primary md:text-[28px]">
            Frequently asked questions
          </h2>
          <div
            className="hide-scrollbar mt-4 flex gap-2 overflow-x-auto border-b border-border"
            role="tablist"
            aria-label="Rewards FAQ categories"
          >
            {faqCategories.map((category) => {
              const selected = category === activeFaqCategory;
              return (
                <button
                  key={category}
                  id={`faq-tab-${faqId(category)}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`faq-panel-${faqId(category)}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveFaqCategory(category)}
                  className={`shrink-0 border-b-[3px] px-4 py-3 text-sm font-bold transition-colors ${
                    selected
                      ? "border-brand text-brand"
                      : "border-transparent text-secondary hover:text-primary"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div
            id={`faq-panel-${faqId(activeFaqCategory)}`}
            role="tabpanel"
            aria-labelledby={`faq-tab-${faqId(activeFaqCategory)}`}
            className="mt-4 grid gap-2.5"
          >
            {visibleFaqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-lg border border-border bg-white px-5 py-4 open:bg-cream/40"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-primary">
                  {faq.question}
                  <Icon
                    name="chevron-down"
                    className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180"
                  />
                </summary>
                <p className="mt-3 text-sm leading-6 text-secondary">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}
