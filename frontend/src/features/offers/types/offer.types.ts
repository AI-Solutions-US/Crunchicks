export type Offer = {
  id: string;
  category: string;
  badge?: string;
  badges?: string[];
  title: string;
  description: string;
  priceLabel?: string;
  ctaLabel?: string;
  href: string;
  art: string;
};
