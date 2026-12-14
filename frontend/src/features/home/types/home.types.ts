export type HomeSlideTheme = "orange" | "cream";

export type HomeSlide = {
  id: string;
  title: string;
  description: string;
  eyebrow: string;
  href: string;
  art: string;
  actionLabel?: string;
  badge?: string;
  legal?: string;
  theme?: HomeSlideTheme;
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
  /** Card label; mock content falls back to the position-based label. */
  eyebrow?: string;
};
