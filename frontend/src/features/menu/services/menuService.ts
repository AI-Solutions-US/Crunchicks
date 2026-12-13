import { apiRequest } from "@/src/lib/api/client";
import { getDataSource, mockService } from "@/src/lib/api/dataSource";
import { isApiError } from "@/src/lib/api/errors";
import { menuCategories, menuItems, menuPromotions } from "../data/mockMenu";
import type {
  ApiMenuResponse,
  ApiProductDetailResponse,
} from "../types/menuApi.types";
import type { MenuItem, MenuPromotion, MenuSection } from "../types/menu.types";
import {
  mapApiMenu,
  mapApiProductSummary,
  type RestaurantMenu,
} from "./menuApiMappers";

function requireRestaurantId(operation: string, restaurantId?: string): string {
  if (!restaurantId) {
    throw new Error(
      `${operation} requires a selected restaurant ID when NEXT_PUBLIC_DATA_SOURCE is "api".`,
    );
  }
  return restaurantId;
}

function restaurantPath(restaurantId: string) {
  return `/api/v1/restaurants/${encodeURIComponent(restaurantId)}`;
}

/**
 * API mode: the store-scoped published menu. A restaurant without an active
 * release returns an empty menu (`releaseId: null`); an unknown restaurant
 * throws `ApiError` with code `restaurant_not_found`.
 */
export async function getRestaurantMenu(restaurantId: string): Promise<RestaurantMenu> {
  const menu = await apiRequest<ApiMenuResponse>(
    `${restaurantPath(restaurantId)}/menu`,
  );
  return mapApiMenu(menu);
}

/** API mode: raw store-scoped product detail. Throws `ApiError` on failure. */
export async function getRestaurantProductDetail(
  restaurantId: string,
  productId: string,
): Promise<ApiProductDetailResponse> {
  return apiRequest<ApiProductDetailResponse>(
    `${restaurantPath(restaurantId)}/menu/products/${encodeURIComponent(productId)}`,
  );
}

export async function getMenuCategories(restaurantId?: string) {
  if (getDataSource() === "api") {
    const menu = await getRestaurantMenu(
      requireRestaurantId("menu.getCategories", restaurantId),
    );
    return menu.categories;
  }

  return mockService("menu.getCategories", () => menuCategories);
}

export async function getMenuSections(restaurantId?: string): Promise<MenuSection[]> {
  if (getDataSource() === "api") {
    const menu = await getRestaurantMenu(
      requireRestaurantId("menu.getSections", restaurantId),
    );
    return menu.sections;
  }

  return mockService("menu.getSections", () =>
    menuCategories.map((category) => ({
      category,
      items: menuItems.filter((item) => item.categoryId === category.id),
    })),
  );
}

/** Menu promotions have no API contract; API mode returns none. */
export async function getMenuPromotions(): Promise<MenuPromotion[]> {
  if (getDataSource() === "api") {
    return [];
  }

  return mockService("menu.getPromotions", () => menuPromotions);
}

export async function getMenuSection(sectionId: string, restaurantId?: string) {
  if (getDataSource() === "api") {
    const menu = await getRestaurantMenu(
      requireRestaurantId("menu.getSection", restaurantId),
    );
    const section = menu.sections.find((item) => item.category.id === sectionId);
    return { category: section?.category ?? null, items: section?.items ?? [] };
  }

  return mockService("menu.getSection", () => {
    const category =
      menuCategories.find((item) => item.id === sectionId) ?? null;
    const items = menuItems.filter((item) => item.categoryId === sectionId);

    return { category, items };
  });
}

export async function getMenuItem(
  itemId: string,
  restaurantId?: string,
): Promise<MenuItem | null> {
  if (getDataSource() === "api") {
    try {
      const detail = await getRestaurantProductDetail(
        requireRestaurantId("menu.getMenuItem", restaurantId),
        itemId,
      );
      return mapApiProductSummary(detail.product);
    } catch (error) {
      if (isApiError(error) && error.code === "menu_product_not_found") {
        return null;
      }
      throw error;
    }
  }

  return mockService(
    "menu.getMenuItem",
    () => menuItems.find((item) => item.id === itemId) ?? null,
  );
}
