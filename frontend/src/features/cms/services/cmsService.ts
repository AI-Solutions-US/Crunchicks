import { serverMockService as mockService } from "@/src/lib/api/serverMockService";
import { cmsAssets, cmsProducts, cmsPromotions } from "../data/mockCms";

export async function getCmsProducts() {
  return mockService("cms.getProducts", () => cmsProducts);
}

export async function getCmsPromotions() {
  return mockService("cms.getPromotions", () => cmsPromotions);
}

export async function getCmsAssets() {
  return mockService("cms.getAssets", () => cmsAssets);
}
