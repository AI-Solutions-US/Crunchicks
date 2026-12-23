import type { CrowdFavorite, HomePromotion, HomeSlide } from "../types/home.types";

/**
 * Frontend-owned homepage content used when NEXT_PUBLIC_DATA_SOURCE is "api".
 * The backend has no homepage-content contract, so this copy is static and
 * deliberately contains no product names, prices, or product links: menus and
 * prices are restaurant-specific and come from the menu API after a
 * restaurant is selected.
 */
export const staticHomeSlides: HomeSlide[] = [
  {
    id: "choose-restaurant",
    eyebrow: "Crunchicks",
    title: "Order Ahead",
    description:
      "Choose a restaurant to see its menu, prices, and availability.",
    href: "/store-locator?callbackUrl=%2Fmenu",
    actionLabel: "Find a Restaurant",
    theme: "orange",
    art: "chicken-sandwich",
  },
  {
    id: "browse-menu",
    eyebrow: "Crunchicks",
    title: "Explore the Menu",
    description: "Browse the menu for your selected restaurant.",
    href: "/menu",
    actionLabel: "View Menu",
    theme: "cream",
    art: "family-meal",
  },
];

/** Empty until there is a real promotion to show; issue #21 moves this to the CMS. */
export const staticHomePromotions: HomePromotion[] = [];

/** Kinds of food, not products: those depend on the chosen restaurant. */
export const staticHomeDishes: CrowdFavorite[] = [
  { id: "sandwiches", name: "Sandwiches", href: "/menu", art: "chicken-sandwich" },
  { id: "tenders", name: "Tenders", href: "/menu", art: "tenders" },
  { id: "wings", name: "Wings", href: "/menu", art: "party-wings" },
  { id: "loaded-fries", name: "Loaded fries", href: "/menu", art: "loaded-fries" },
  { id: "rice-platters", name: "Rice platters", href: "/menu", art: "rice-platter" },
  { id: "shawarma", name: "Shawarma", href: "/menu", art: "shawarma" },
  { id: "seafood", name: "Seafood", href: "/menu", art: "shrimp" },
  { id: "shakes", name: "Shakes and smoothies", href: "/menu", art: "strawberry-shake" },
];
