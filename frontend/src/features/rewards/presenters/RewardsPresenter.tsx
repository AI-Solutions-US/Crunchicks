"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { Icon } from "@/src/components/shared/Icon";
import { Button } from "@/src/components/ui/Button";
import { SignupTrigger } from "@/src/features/signup/components/SignupTrigger";
import { useRewardsStack } from "../hooks/useRewardsStack";
import type {
  RewardFreebie,
  RewardTier,
  RewardsAccount,
  RewardsFaq,
  RewardsFaqCategory,
} from "../types/rewards.types";

type Props = {
  account: RewardsAccount;
  tiers: RewardTier[];
  freebies: RewardFreebie[];
  faqs: RewardsFaq[];
  isModalOpen: boolean;
  onOpenSignIn: () => void;
  onCloseSignIn: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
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

const stackTopOffsets = {
  mobile: [131, 139, 148, 157, 166],
  desktop: [150, 165, 180, 195, 210],
};

const stackScaleByDistance = [1, 0.9, 0.8, 0.7, 0.6];
const stackBrightnessByDistance = [1, 0.9, 0.9, 0.8, 0.7];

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
        className="h-20 w-[110px] shrink-0 bg-white [&_svg]:scale-[1.3]"
      />
      <div>
        <p className="text-sm font-bold leading-5 text-primary">{freebie.title}</p>
        <span className="mt-2 inline-flex rounded-full bg-teal px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em] text-white">
          Free
        </span>
      </div>
    </div>
  );
}

export function RewardsPresenter({
  account,
  tiers,
  freebies,
  faqs,
  isModalOpen,
  onOpenSignIn,
  onCloseSignIn,
  onSignIn,
  onSignOut,
}: Props) {
  const [activeFreebie, setActiveFreebie] = useState(0);
  const [activeFaqCategory, setActiveFaqCategory] =
    useState<RewardsFaqCategory>("General");
  const { activeIndex, registerItem } = useRewardsStack(tiers.length);

  const visibleFaqs = faqs.filter(
    (faq) => faq.category === activeFaqCategory,
  );

  return (
    <div className="bg-cream">
      <nav
        className="border-b border-[#eadcc7] bg-cream"
        aria-label="Rewards sections"
      >
        <div className="mx-auto flex max-w-[1120px] items-center justify-start gap-7 overflow-x-auto px-4 md:justify-center">
          {subnav.map((item) => (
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
        style={{
          background:
            "radial-gradient(circle at 28% 18%, #ff9d4d 0%, var(--brand) 48%, var(--brand-dark) 100%)",
        }}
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
              className={`rewards-animate-coin absolute grid place-items-center rounded-full border-4 border-white/70 bg-[#ffcf68] text-xs font-bold text-[#8a4300] shadow-lg ${coin.className}`}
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
              className="rewards-animate-support mt-3 max-w-lg text-lg leading-7 text-white/90"
              style={{ animationDelay: "120ms" }}
            >
              Earn 10 points for every $1 you spend
            </p>

            {account.signedIn ? (
              <div
                className="rewards-animate-cta mt-6 flex flex-wrap items-center gap-4"
                style={{ animationDelay: "200ms" }}
              >
                {account.points === null ? null : (
                  <div className="rounded-lg bg-white/15 px-5 py-3">
                    <p className="text-3xl font-bold leading-none">{account.points}</p>
                    <p className="mt-1 text-xs font-bold uppercase tracking-[0.1em] text-white/80">
                      points
                    </p>
                  </div>
                )}
                <p className="text-sm text-white/90">
                  Welcome, <span className="font-bold">{account.name}</span>
                </p>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="text-sm font-bold underline underline-offset-4"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <div
                className="rewards-animate-cta mt-8 flex flex-wrap items-center gap-4"
                style={{ animationDelay: "200ms" }}
              >
                <button
                  type="button"
                  onClick={onOpenSignIn}
                  className="inline-flex min-h-12 items-center rounded-full bg-white px-8 text-sm font-bold text-brand transition-colors hover:bg-cream"
                >
                  Sign Up
                </button>
                <button
                  type="button"
                  onClick={onOpenSignIn}
                  className="text-sm font-bold text-white underline underline-offset-4"
                >
                  Already have an account? Sign in
                </button>
              </div>
            )}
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

      <section
        id="how-it-works"
        className="scroll-mt-28 bg-brand px-4 py-12 text-white"
      >
        <div className="mx-auto grid max-w-[1120px] items-center gap-8 md:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="font-script text-4xl leading-none text-white">
              How it works
            </p>
            <h2 className="mt-2 text-3xl font-bold md:text-[40px]">$1 = 10 Points</h2>
            <p className="mt-2 text-lg font-bold">Dig in and let the rewards roll in!</p>
            <p className="mt-3 max-w-md text-sm leading-6 text-white/85">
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
                className="h-24 w-full bg-white [&_svg]:scale-[1.3]"
              />
              <p className="text-sm font-bold text-primary">Biscuit</p>
              <p className="text-xs font-bold text-teal">+ 100 pts</p>
            </div>
            <div className="flex flex-col items-center rounded-lg bg-white p-3 text-center">
              <FoodIllustration
                variant="fries"
                className="h-24 w-full bg-white [&_svg]:scale-[1.3]"
              />
              <p className="text-sm font-bold text-primary">Regular Side</p>
              <p className="text-xs font-bold text-teal">+ 150 pts</p>
            </div>
          </div>
        </div>

        <ol className="mx-auto mt-9 grid max-w-[1120px] gap-3 md:grid-cols-3">
          {[
            ["01", "Join", "Create a rewards account to start earning."],
            ["02", "Earn", "Collect 10 points for every $1 you spend."],
            ["03", "Redeem", "Trade points for free menu favorites."],
          ].map(([step, title, description]) => (
            <li
              key={step}
              className="rounded-lg border border-white/20 bg-white/10 p-4"
            >
              <p className="text-xs font-bold tracking-[0.16em] text-white/70">
                {step}
              </p>
              <h3 className="mt-1 text-lg font-bold">{title}</h3>
              <p className="mt-1 text-sm leading-5 text-white/80">{description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        id="rewards"
        className="scroll-mt-28 bg-[#eb7300] px-4 py-12 text-white"
      >
        <div className="mx-auto grid max-w-[1120px] gap-8 md:grid-cols-[0.9fr_1.1fr]">
          <div className="top-0 self-start md:sticky md:top-[150px]">
            <p className="font-script text-4xl leading-none text-white">
              Rewards
            </p>
            <h2 className="mt-2 text-4xl font-bold md:text-[52px]">$1 =</h2>
            <p className="text-4xl font-bold md:text-[52px]">10 Points</p>
            <p className="mt-2 text-lg font-bold">
              Dig in and let the rewards roll in!
            </p>
            <p className="mt-3 max-w-md text-sm leading-6 text-white/85">
              Keep stacking points and your next favorite is on us.
            </p>
          </div>

          <div className="relative">
            {tiers.map((tier, index) => {
              const distance = activeIndex - index;
              const scale =
                stackScaleByDistance[Math.min(distance, stackScaleByDistance.length - 1)] ??
                1;
              const brightness =
                stackBrightnessByDistance[
                  Math.min(distance, stackBrightnessByDistance.length - 1)
                ] ?? 1;

              return (
                <div
                  key={tier.title}
                  ref={registerItem(index)}
                  className="rewards-stack-item relative flex items-start justify-center md:justify-start"
                >
                  <article
                    className="rewards-stack-card w-[90%] rounded-xl bg-white p-4 text-center text-primary shadow-xl md:w-[400px]"
                    style={
                      {
                        "--stack-top-mobile": `${stackTopOffsets.mobile[index % stackTopOffsets.mobile.length]}px`,
                        "--stack-top-desktop": `${stackTopOffsets.desktop[index % stackTopOffsets.desktop.length]}px`,
                        zIndex: index + 1,
                        transform: `scale(${scale})`,
                        filter: `brightness(${brightness})`,
                      } as CSSProperties
                    }
                  >
                    <FoodIllustration
                      variant={tier.art}
                      className="mx-auto h-28 w-full bg-white [&_svg]:scale-[1.3]"
                    />
                    <p className="mt-2 text-xs font-bold uppercase tracking-[0.08em] text-teal">
                      {tier.points} points
                    </p>
                    <h3 className="mt-1 text-lg font-bold">{tier.title}</h3>
                    <p className="mt-1 text-sm leading-5 text-secondary">
                      {tier.description}
                    </p>
                  </article>
                </div>
              );
            })}
          </div>
        </div>
      </section>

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

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/50 px-4"
          role="presentation"
          onClick={onCloseSignIn}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-lg bg-white shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sign-in-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-brand px-5 py-4 text-white">
              <p className="font-script text-3xl leading-none">Rewards</p>
              <button
                type="button"
                onClick={onCloseSignIn}
                className="grid h-8 w-8 place-items-center rounded-full text-white hover:bg-white/15"
                aria-label="Close sign in dialog"
              >
                <Icon name="close" className="h-4 w-4" />
              </button>
            </div>
            <div className="px-6 py-6">
              <h2 id="sign-in-title" className="text-2xl font-bold text-primary">
                Join Crunchicks Rewards
              </h2>
              <p className="mt-2 text-sm leading-6 text-secondary">
                This is a simulated sign-in for interface verification. No
                credentials are collected and no account is created.
              </p>
              <ul className="mt-4 grid gap-2 text-sm text-primary">
                <li className="flex items-center gap-2">
                  <Icon name="check" className="h-4 w-4 text-teal" />
                  Earn points on eligible orders
                </li>
                <li className="flex items-center gap-2">
                  <Icon name="check" className="h-4 w-4 text-teal" />
                  Unlock free menu favorites
                </li>
                <li className="flex items-center gap-2">
                  <Icon name="check" className="h-4 w-4 text-teal" />
                  Get member-only offers
                </li>
              </ul>
              <div className="mt-6 flex gap-3">
                <Button variant="secondary" className="flex-1" onClick={onCloseSignIn}>
                  Cancel
                </Button>
                <Button className="flex-1" onClick={onSignIn}>
                  Continue as guest
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
