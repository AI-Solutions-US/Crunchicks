import type {
  CrowdFavorite,
  HomePromotion,
  HomeSlide,
} from "../types/home.types";

export const homeSlides: HomeSlide[] = [
  {
    id: "crispy-chicken-sandwich",
    title: "Crispy Chicken Sandwich",
    description:
      "Crispy chicken fillet, lettuce, and pickle on a toasted buttered bun.",
    href: "/menu/section/sandwiches",
    actionLabel: "Order Now",
    theme: "orange",
    art: "sandwich",
    exploded: true,
  },
  {
    id: "family-meals",
    eyebrow: "Big Meal. Family Style.",
    title: "Feast for the whole table",
    description:
      "Whole wings or tenders with large sides, biscuits, and sauces.",
    href: "/menu/section/family",
    actionLabel: "Order Now",
    theme: "cream",
    art: "meal",
  },
  {
    id: "cajun-butterfly-shrimp",
    eyebrow: "Seafood",
    title: "Cajun Butterfly Shrimp",
    description:
      "Crispy Cajun jumbo butterfly shrimp with cocktail sauce on the side.",
    href: "/menu/section/seafood",
    actionLabel: "Order Now",
    theme: "cream",
    art: "seafood",
  },
];

export const crowdFavorites: CrowdFavorite[] = [
  { id: "classic-tender", name: "Classic Tender", href: "/menu/section/tenders", art: "tenders" },
  { id: "classic-whole-wing", name: "Classic Whole Wing", href: "/menu/section/wings", art: "wings" },
  { id: "two-tender-meal", name: "2 Tender Meal", href: "/menu/section/kids", art: "meal" },
  { id: "loaded-fries", name: "Loaded Fries", href: "/menu/section/sides", art: "fries" },
];

export const homePromotions: HomePromotion[] = [
  {
    id: "holiday",
    eyebrow: "Limited time",
    tone: "cream",
    title: "All Flavor, No Hassle",
    description: "Seasonal favorites are available for a limited time.",
    actionLabel: "Learn More",
    href: "/menu/section/limited",
    art: "meal",
  },
  {
    id: "smoothies",
    eyebrow: "New",
    tone: "paper",
    title: "Fresh & Fruity Smoothies",
    description: "Mango, Strawberry, and Orange smoothies.",
    actionLabel: "View Drinks",
    href: "/menu/section/drinks",
    art: "drink",
  },
  {
    id: "foundation",
    eyebrow: "Community",
    tone: "soft",
    title: "Serving with Love",
    description: "Learn how the brand-supported community initiative works.",
    actionLabel: "Learn More",
    href: "/foundation",
    art: "foundation",
  },
];
