import { getDataSource, mockService } from "@/src/lib/api/dataSource";
import { isApiError } from "@/src/lib/api/errors";
import { getMockProductCustomization } from "../data/mockCustomizations";
import { getMenuItem, getRestaurantProductDetail } from "./menuService";
import { mapApiProductCustomization } from "./menuApiMappers";
import type { ProductCustomization } from "../types/customization.types";

/** Mock-only: maps reference-site product UUIDs to local fixture IDs. */
const productAliases: Record<string, string> = {
  "4c708ef0-a467-44e7-b6ac-44e361602b90": "honey-biscuit",
  "a99dfd5a-01ce-478c-a265-0105a0afece2": "classic-sandwich",
  "0980c43a-57da-4fc7-a31b-302c23e4bb44": "wrap",
  "07331596-b193-4153-bd92-55c2575d1cf1": "bacon-sandwich",
};

/**
 * Returns the customizer model for a product. In API mode `locationId` (the
 * selected restaurant ID) is required; `null` means the product does not
 * exist in that restaurant's published menu. Other API failures throw.
 */
export async function getProductCustomization(
  productId: string,
  locationId?: string,
): Promise<ProductCustomization | null> {
  if (getDataSource() === "api") {
    if (!locationId) {
      throw new Error(
        'menu.getProductCustomization requires a selected restaurant ID when NEXT_PUBLIC_DATA_SOURCE is "api".',
      );
    }

    try {
      const detail = await getRestaurantProductDetail(locationId, productId);
      return mapApiProductCustomization(detail);
    } catch (error) {
      if (isApiError(error) && error.code === "menu_product_not_found") {
        return null;
      }
      throw error;
    }
  }

  return mockService("menu.getProductCustomization", async () => {
    const resolvedId = productAliases[productId] ?? productId;
    const item = await getMenuItem(resolvedId);
    if (!item) return null;
    return getMockProductCustomization(item);
  });
}
