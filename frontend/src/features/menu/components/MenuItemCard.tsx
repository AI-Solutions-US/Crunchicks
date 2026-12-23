import Link from "next/link";
import { DishPicture } from "@/src/components/shared/DishPicture";
import type { MenuItem } from "../types/menu.types";

export function MenuItemCard({
  item,
  sectionId,
}: {
  item: MenuItem;
  sectionId: string;
}) {
  const callbackUrl = `/menu/section/${sectionId}?sectionId=${sectionId}`;
  const href = `/menu/picker/${item.id}?callbackUrl=${encodeURIComponent(callbackUrl)}`;

  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white transition-shadow hover:shadow-[0_6px_20px_rgba(32,22,14,.12)]"
    >
      <DishPicture
        photo={item.photo}
        sizes="(min-width: 1024px) 20rem, 50vw"
        variant={item.art}
        explodeOnHover
        className={`aspect-[4/3] w-full bg-surface-soft p-3 ${item.available === false ? "opacity-50 grayscale" : ""}`}
      />
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <h3 className="text-[15px] font-bold leading-5 text-primary sm:text-[17px] sm:leading-6">
          {item.name}
        </h3>
        {item.description ? (
          <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-secondary sm:text-sm">
            {item.description}
          </p>
        ) : null}
        <p className={`mt-auto pt-3 text-sm font-bold ${item.available === false ? "text-secondary" : "text-primary"}`}>
          {item.available === false
            ? "Sold out"
            : `${item.priceIsFrom ? "From " : ""}$${item.price.toFixed(2)}`}
        </p>
      </div>
    </Link>
  );
}
