export type MenuCategory = {
  id: string;
  name: string;
  href: string;
  art: string;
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
  price: number;
  categoryId: string;
  art: string;
};

export type MenuSection = {
  category: MenuCategory;
  items: MenuItem[];
};
