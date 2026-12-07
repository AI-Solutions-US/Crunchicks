import Link from "next/link";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import type { Offer } from "../types/offer.types";

export function OfferCard({ offer }: { offer: Offer }) {
  const tags = offer.badges ?? (offer.badge ? [offer.badge] : []);

  return (
    <article className="relative flex min-h-[300px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_1px_5px_rgba(32,22,14,.09)]">
      <div className="relative">
        <FoodIllustration
          variant={offer.art}
          className="h-40 w-full bg-white [&_svg]:scale-[1.2]"
        />

        {tags.length > 0 && (
          <div className="absolute left-0 top-0 z-10 flex flex-col gap-1">
            {tags.map((tag) => (
              <span
                key={tag}
                className="rounded-br-[5px] bg-offer-teal px-2 py-0.5 text-xs font-bold uppercase tracking-[0.06em] text-white"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-3">
        <h2 className="text-[15px] font-bold leading-5 text-primary">
          {offer.title}
        </h2>
        <p className="mt-1.5 flex-1 text-[13px] leading-5 text-secondary">
          {offer.description}
        </p>
        <div className="mt-3 flex items-end justify-between gap-2">
          <span className="text-[13px] font-bold text-primary">
            {offer.priceLabel ?? ""}
          </span>
          <Link
            href={offer.href}
            className="inline-flex min-h-8 items-center rounded bg-[#1f1f1f] px-3 text-xs font-bold text-white transition-colors hover:bg-black"
          >
            {offer.ctaLabel ?? "Pick Up"}
          </Link>
        </div>
      </div>
    </article>
  );
}
