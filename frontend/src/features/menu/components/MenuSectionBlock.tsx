import Link from "next/link";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { MenuItemCard } from "./MenuItemCard";
import type { MenuSection } from "../types/menu.types";

export function MenuSectionBlock({ section }: { section: MenuSection }) {
  const { category, items } = section;
  const headingId = `menu-section-heading-${category.id}`;

  return (
    <section
      id={`menu-section-${category.id}`}
      aria-labelledby={headingId}
      className="scroll-mt-[120px]"
    >
      <h2 id={headingId} className="text-[26px] font-bold text-primary">
        {category.name}
      </h2>

      {category.id === "bundles" ? (
        <Link
          href={category.href}
          className="mt-4 flex items-center gap-4 overflow-hidden rounded-lg bg-white p-4 shadow-[0_1px_4px_rgba(32,22,14,.09)] transition-shadow hover:shadow-md"
        >
          <FoodIllustration
            variant="meal"
            className="h-28 w-36 shrink-0 bg-white [&_svg]:scale-[1.35]"
          />
          <div>
            <h3 className="text-lg font-bold text-primary">
              Build Your Own Bundle
            </h3>
            <p className="mt-1 text-sm leading-5 text-secondary">
              Pick your favorites and make the meal your own.
            </p>
          </div>
        </Link>
      ) : items.length > 0 ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <MenuItemCard key={item.id} item={item} sectionId={category.id} />
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-lg bg-white p-6 shadow-sm">
          <p className="text-sm text-secondary">
            This menu section does not contain mock items yet.
          </p>
        </div>
      )}
    </section>
  );
}
