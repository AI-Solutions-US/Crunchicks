import Link from "next/link";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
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
      className="group flex min-h-[148px] items-stretch gap-3 overflow-hidden rounded-lg bg-white p-4 shadow-[0_1px_4px_rgba(32,22,14,.09)] transition-shadow hover:shadow-md"
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="text-[17px] font-bold leading-6 text-primary">
          {item.name}
        </h3>
        <p className="mt-1 line-clamp-3 text-sm leading-5 text-secondary">
          {item.description}
        </p>
        {item.available === false ? (
          <p className="mt-auto pt-2 text-sm font-bold text-secondary">
            Currently unavailable
          </p>
        ) : (
          <p className="mt-auto pt-2 text-sm font-bold text-primary">
            {item.priceIsFrom ? "From " : null}${item.price.toFixed(2)}
          </p>
        )}
      </div>
      <FoodIllustration
        variant={item.art}
        className="h-[116px] w-[32%] shrink-0 self-center bg-white transition-transform duration-300 [&_svg]:scale-[1.4] group-hover:scale-[1.04] md:w-[38%]"
      />
    </Link>
  );
}
