import Link from "next/link";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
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
          className="group flex items-center gap-3 bg-white px-4 py-2.5 transition-transform md:flex-col md:gap-0 md:overflow-hidden md:rounded-lg md:px-0 md:py-0 md:shadow-[0_1px_5px_rgba(32,22,14,.08)] md:hover:-translate-y-1"
        >
          <FoodIllustration
            variant={category.art}
            className="h-16 w-24 shrink-0 bg-white [&_svg]:scale-[1.55] md:h-36 md:w-full md:transition-transform md:duration-300 md:group-hover:scale-[1.03] md:[&_svg]:scale-[1.3]"
          />
          <span className="flex-1 text-center text-base font-bold text-primary md:flex-none md:py-4 md:text-[17px]">
            {category.name}
          </span>
        </Link>
      ))}
    </div>
  );
}
