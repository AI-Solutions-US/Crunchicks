import type { Photo } from "@/src/lib/photo";

export type MenuCategory = {
  id: string;
  name: string;
  href: string;
  art: string;
  photo?: Photo;
};

export type MenuPromotion = {
  id: string;
  title: string;
  description: string;
  href: string;
  art: string;
};

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  /**
   * Display-only price. In API mode it is derived from the backend decimal
   * string (`fromPrice` or the selected variant price); the backend remains
   * authoritative for quotes and orders.
   */
  price: number;
  categoryId: string;
  /** The illustration, by dish ID. */
  art: string;
  /** Shown instead of the illustration when staff uploaded one. */
  photo?: Photo;
  /**
   * `false` when the API reports the product as unavailable or unpriced for
   * the selected restaurant. Mock fixtures omit it (treated as available).
   */
  available?: boolean;
  /** `true` when `price` is the lowest of several variant prices (API mode). */
  priceIsFrom?: boolean;
};

export type MenuSection = {
  category: MenuCategory;
  items: MenuItem[];
};
