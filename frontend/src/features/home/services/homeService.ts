import { getDataSource, mockService } from "@/src/lib/api/dataSource";
import {
  crowdFavorites,
  homePromotions,
  homeSlides,
} from "../data/mockHome";
import { staticHomeDishes, staticHomePromotions, staticHomeSlides } from "../data/staticHome";
import type { CrowdFavorite, HomePromotion, HomeSlide } from "../types/home.types";

export type HomeContent = {
  slides: HomeSlide[];
  crowdFavorites: CrowdFavorite[];
  promotions: HomePromotion[];
};

export async function getHomeContent(): Promise<HomeContent> {
  if (getDataSource() === "api") {
    // No homepage-content API exists. Use explicitly frontend-owned static
    // copy with no prices or product links.
    return {
      slides: staticHomeSlides,
      crowdFavorites: staticHomeDishes,
      promotions: staticHomePromotions,
    };
  }

  return mockService("home.getContent", () => ({
    slides: homeSlides,
    crowdFavorites,
    promotions: homePromotions,
  }));
}
