export type HomeSlideTheme = "orange" | "cream";
export type HomePromotionTone = "cream" | "paper" | "soft";

export type HomeSlide = {
  id: string;
  title: string;
  description: string;
  eyebrow?: string;
  href: string;
  art: string;
  actionLabel?: string;
  badge?: string;
  legal?: string;
  theme?: HomeSlideTheme;
  /** Shows the dish taken apart. For one layered dish only. */
  exploded?: boolean;
};

export type CrowdFavorite = {
  id: string;
  name: string;
  href: string;
  art: string;
};

export type HomePromotion = {
  id: string;
  title: string;
  description: string;
  actionLabel: string;
  href: string;
  art: string;
  /** Card label authored with the promotion. */
  eyebrow?: string;
  /** Card surface; defaults to paper. */
  tone?: HomePromotionTone;
};
