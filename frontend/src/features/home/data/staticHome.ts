import type { HomePromotion, HomeSlide } from "../types/home.types";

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
    art: "chicken",
  },
  {
    id: "browse-menu",
    eyebrow: "Crunchicks",
    title: "Explore the Menu",
    description: "Browse the menu for your selected restaurant.",
    href: "/menu",
    actionLabel: "View Menu",
    theme: "cream",
    art: "meal",
  },
];

export const staticHomePromotions: HomePromotion[] = [
  {
    id: "foundation",
    title: "Serving with Love",
    description: "Learn how the brand-supported community initiative works.",
    actionLabel: "Learn More",
    href: "/foundation",
    art: "foundation",
    eyebrow: "Community",
  },
];
