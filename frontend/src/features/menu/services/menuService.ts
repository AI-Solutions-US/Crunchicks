import { menuCategories, menuItems, menuPromotions } from "../data/mockMenu";
import type { MenuSection } from "../types/menu.types";

export async function getMenuCategories() {
  return menuCategories;
}

export async function getMenuSections(): Promise<MenuSection[]> {
  return menuCategories.map((category) => ({
    category,
    items: menuItems.filter((item) => item.categoryId === category.id),
  }));
}

export async function getMenuPromotions() {
  return menuPromotions;
}

export async function getMenuSection(sectionId: string) {
  const category =
    menuCategories.find((item) => item.id === sectionId) ?? null;
  const items = menuItems.filter((item) => item.categoryId === sectionId);

  return { category, items };
}

export async function getMenuItem(itemId: string) {
  return menuItems.find((item) => item.id === itemId) ?? null;
}
