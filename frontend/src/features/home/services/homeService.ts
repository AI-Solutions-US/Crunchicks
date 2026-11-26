import {
  crowdFavorites,
  homePromotions,
  homeSlides,
} from "../data/mockHome";

export async function getHomeContent() {
  return {
    slides: homeSlides,
    crowdFavorites,
    promotions: homePromotions,
  };
}
