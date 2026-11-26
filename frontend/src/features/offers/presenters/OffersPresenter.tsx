import Link from "next/link";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { LocationBanner } from "@/src/components/shared/LocationBanner";
import type { Offer } from "../types/offer.types";
import { OfferCard } from "../components/OfferCard";
import { PromoCode } from "../components/PromoCode";

export function OffersPresenter({ offers }: { offers: Offer[] }) {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-surface pb-14 md:min-h-[calc(100vh-6rem)]">
      <LocationBanner callbackPath="/offers" />

      <div className="mx-auto max-w-[1120px] px-4 py-4 md:py-6">
        <section className="rounded-lg bg-white p-4 shadow-[0_1px_4px_rgba(32,22,14,.08)]">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-primary">
              Want tasty deals?{" "}
              <Link href="/signup" className="font-bold underline underline-offset-2">
                Sign up!
              </Link>
            </p>
            <Link
              href="/rewards"
              className="text-sm font-bold text-primary underline underline-offset-4 hover:text-brand"
            >
              Learn More
            </Link>
          </div>
          <div className="mt-3 flex flex-col gap-3 rounded-md bg-[#f7f5f2] px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:py-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <FoodIllustration
                variant="meal"
                className="h-14 w-20 shrink-0 bg-transparent [&_svg]:scale-[1.4]"
              />
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold text-primary">
                  Your choice, it’s on us
                </p>
                <p className="text-sm leading-5 text-secondary">
                  Enjoy a regular side, small drink, or Apple Pie with a $5 min.
                  purchase
                </p>
              </div>
            </div>
            <Link
              href="/signup"
              className="inline-flex min-h-10 w-full shrink-0 items-center justify-center rounded-full bg-brand px-5 text-sm font-bold text-white transition-colors hover:bg-brand-dark sm:w-auto"
            >
              Sign Up
            </Link>
          </div>
        </section>

        <div className="mt-7 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-primary">Offers</h1>
            <p className="mt-1 text-sm text-secondary">
              Prices and availability vary by location.
            </p>
          </div>
          <PromoCode />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {offers.map((offer) => (
            <OfferCard key={offer.id} offer={offer} />
          ))}
        </div>
      </div>
    </div>
  );
}
