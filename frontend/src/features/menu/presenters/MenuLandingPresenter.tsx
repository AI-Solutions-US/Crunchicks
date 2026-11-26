import { LocationBanner } from "@/src/components/shared/LocationBanner";
import { MenuCategoryGrid } from "../components/MenuCategoryGrid";
import { MenuPromoRail } from "../components/MenuPromoRail";
import type { MenuCategory, MenuPromotion } from "../types/menu.types";

export function MenuLandingPresenter({
  categories,
  promotions,
}: {
  categories: MenuCategory[];
  promotions: MenuPromotion[];
}) {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-surface pb-10 md:min-h-[calc(100vh-6rem)]">
      <LocationBanner />
      <MenuPromoRail promotions={promotions} />
      <section className="mx-auto max-w-[1120px] md:px-4" aria-label="Menu categories">
        <MenuCategoryGrid categories={categories} />
      </section>
    </div>
  );
}