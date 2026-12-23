import Link from "next/link";
import { DishPicture } from "@/src/components/shared/DishPicture";
import type { MenuCategory } from "../types/menu.types";

export function MenuCategoryGrid({
  categories,
}: {
  categories: MenuCategory[];
}) {
  return (
    <div className="grid grid-cols-1 divide-y divide-border bg-white md:grid-cols-4 md:gap-4 md:divide-y-0 md:bg-transparent xl:grid-cols-5">
      {categories.map((category) => (
        <Link
          key={category.id}
          href={category.href}
          className="group flex items-center gap-3 bg-white px-4 py-2.5 md:flex-col md:gap-0 md:overflow-hidden md:rounded-lg md:px-0 md:py-0 md:shadow-[0_1px_5px_rgba(32,22,14,.08)]"
        >
          <DishPicture
            photo={category.photo}
            sizes="(min-width: 768px) 20rem, 10rem"
            variant={category.art}
            explodeOnHover
            className="h-16 w-24 shrink-0 md:h-40 md:w-full md:bg-surface-soft md:p-2"
          />
          <span className="flex-1 text-center text-base font-bold text-primary md:flex-none md:py-4 md:text-[17px]">
            {category.name}
          </span>
        </Link>
      ))}
    </div>
  );
}
