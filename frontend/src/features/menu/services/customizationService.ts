import { getMockProductCustomization } from "../data/mockCustomizations";
import { getMenuItem } from "./menuService";
import type { ProductCustomization } from "../types/customization.types";

const productAliases: Record<string, string> = {
  "4c708ef0-a467-44e7-b6ac-44e361602b90": "honey-biscuit",
  "a99dfd5a-01ce-478c-a265-0105a0afece2": "classic-sandwich",
  "0980c43a-57da-4fc7-a31b-302c23e4bb44": "wrap",
  "07331596-b193-4153-bd92-55c2575d1cf1": "bacon-sandwich",
};

export async function getProductCustomization(
  productId: string,
  locationId?: string,
): Promise<ProductCustomization | null> {
  void locationId;
  const resolvedId = productAliases[productId] ?? productId;
  const item = await getMenuItem(resolvedId);
  if (!item) return null;
  return getMockProductCustomization(item);
}
