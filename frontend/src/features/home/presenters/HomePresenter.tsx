import Link from "next/link";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { Icon } from "@/src/components/shared/Icon";
import { HomeCarousel } from "../components/HomeCarousel";
import { PrivacyNotice } from "../components/PrivacyNotice";
import type {
  CrowdFavorite,
  HomePromotion,
  HomePromotionTone,
  HomeSlide,
} from "../types/home.types";

type HomePresenterProps = {
  slides: HomeSlide[];
  crowdFavorites: CrowdFavorite[];
  promotions: HomePromotion[];
};

const promotionTones: Record<HomePromotionTone, string> = {
  cream: "bg-cream",
  paper: "bg-white",
  teal: "bg-teal/10",
};

function promotionGridClass(count: number) {
  if (count <= 1) return "mx-auto grid max-w-md gap-4";
  if (count === 2) return "mx-auto grid max-w-4xl gap-4 md:grid-cols-2 md:gap-5";
  return "grid gap-4 md:grid-cols-3 md:gap-5";
}

export function HomePresenter({
  slides,
  crowdFavorites,
  promotions,
}: HomePresenterProps) {
  return (
    <div className="bg-surface pb-12 md:pb-16">
      <h1 className="sr-only">Crunchicks</h1>

      <section className="pt-0 md:pt-5">
        <HomeCarousel slides={slides} />

        <div className="mx-auto mt-5 flex max-w-3xl flex-col gap-3 px-5 sm:flex-row sm:justify-center">
          <Link
            href="/store-locator?mode=pickup"
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-brand-action px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-action-dark sm:max-w-[300px]"
          >
            <Icon name="bag" className="h-4 w-4" />
            Order Pickup
          </Link>
          <Link
            href="/store-locator?mode=delivery"
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border border-border bg-white px-6 text-sm font-bold text-primary shadow-sm transition-colors hover:border-brand-action hover:text-brand-action sm:max-w-[300px]"
          >
            <Icon name="delivery" className="h-5 w-5" />
            Order Delivery
          </Link>
        </div>
      </section>

      {crowdFavorites.length > 0 ? (
        <section className="mx-auto mt-8 max-w-[1440px] px-4 md:mt-10 md:px-6">
          <h2 className="text-balance text-[21px] font-bold text-primary md:text-[26px]">
            Try out our crowd favorites
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
            {crowdFavorites.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="group overflow-hidden rounded-2xl bg-white shadow-[0_1px_4px_rgba(32,22,14,.08)] motion-safe:transition-transform motion-safe:hover:-translate-y-1"
              >
                <FoodIllustration
                  variant={item.art}
                  className="h-32 w-full bg-white motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.03] md:h-44"
                />
                <div className="px-3 pb-4 pt-2 text-center">
                  <h3 className="text-sm font-bold text-primary md:text-base">
                    {item.name}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {promotions.length > 0 ? (
        <section className="mx-auto mt-10 max-w-[1440px] px-4 md:mt-14 md:px-6">
          <div className={promotionGridClass(promotions.length)}>
            {promotions.map((promotion) => (
              <article
                key={promotion.id}
                className={`overflow-hidden rounded-2xl ${
                  promotionTones[promotion.tone ?? "paper"]
                }`}
              >
                <FoodIllustration
                  variant={promotion.art}
                  className="h-44 w-full md:h-52"
                />
                <div className="p-5 md:p-6">
                  {promotion.eyebrow ? (
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-teal-dark">
                      {promotion.eyebrow}
                    </p>
                  ) : null}
                  <h2 className="mt-2 text-balance text-xl font-bold text-primary">
                    {promotion.title}
                  </h2>
                  <p className="mt-2 text-pretty text-sm leading-6 text-secondary">
                    {promotion.description}
                  </p>
                  <Link
                    href={promotion.href}
                    className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-brand-action px-5 text-sm font-bold text-white transition-colors hover:bg-brand-action-dark"
                  >
                    {promotion.actionLabel}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <PrivacyNotice />
    </div>
  );
}
