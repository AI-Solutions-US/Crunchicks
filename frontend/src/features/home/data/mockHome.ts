import type {
  CrowdFavorite,
  HomePromotion,
  HomeSlide,
} from "../types/home.types";

export const homeSlides: HomeSlide[] = [
  {
    id: "spice-city",
    eyebrow: "Crunchicks",
    title: "Spice City Sandwich",
    description: "Two crispy chicken fillets on a buttery toasted brioche.",
    href: "/menu/picker/spicy-sandwich",
    actionLabel: "Order Now",
    legal:
      "Avail. 11/19 - 11/22 only. At part. U.S. rest. Price may vary. Tax extra. Terms apply.",
    badge: "For $6",
    theme: "orange",
    art: "spicy-sandwich",
  },
  {
    id: "family-meal",
    eyebrow: "Big Meal. Family Style.",
    title: "Feast for the whole table",
    description:
      "5Pc Signature Chicken, 5Pc Tenders, 1 Family Side & 4 Biscuits. Because good food tastes even better together.",
    href: "/menu/section/family",
    actionLabel: "Order Now",
    legal: "*Delivery terms and fees apply",
    badge: "Starting at $20",
    theme: "cream",
    art: "meal",
  },
  {
    id: "honey-biscuit",
    eyebrow: "New menu item",
    title: "Honey Chicken Biscuit",
    description: "Classic crispy chicken fillet on a buttermilk biscuit with honey.",
    href: "/menu/picker/honey-biscuit",
    actionLabel: "Order Now",
    badge: "New",
    theme: "cream",
    art: "biscuit",
  },
];

export const crowdFavorites: CrowdFavorite[] = [
  { id: "signature", name: "3Pc Signature Chicken", href: "/menu/picker/signature-3", art: "chicken" },
  { id: "tenders", name: "3Pc Tenders", href: "/menu/picker/tenders-3", art: "tenders" },
  { id: "wrap", name: "Chicken Wrap", href: "/menu/picker/wrap", art: "wrap" },
  { id: "sandwich", name: "Classic Chicken Sandwich", href: "/menu/picker/classic-sandwich", art: "sandwich" },
];

export const homePromotions: HomePromotion[] = [
  {
    id: "holiday",
    title: "All Flavor, No Hassle",
    description: "Seasonal favorites are available for a limited time.",
    actionLabel: "Learn More",
    href: "/menu/section/limited",
    art: "meal",
  },
  {
    id: "biscuit",
    title: "Honey, We Brought Chicken",
    description: "Discover the newest biscuit-inspired menu item.",
    actionLabel: "Try It Now",
    href: "/menu/picker/honey-biscuit",
    art: "biscuit",
  },
  {
    id: "foundation",
    title: "Serving with Love",
    description: "Learn how the brand-supported community initiative works.",
    actionLabel: "Learn More",
    href: "/foundation",
    art: "foundation",
  },
];

