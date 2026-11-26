import { cmsAssets, cmsProducts, cmsPromotions } from "../data/mockCms";

export async function getCmsProducts() {
  return cmsProducts;
}

export async function getCmsPromotions() {
  return cmsPromotions;
}

export async function getCmsAssets() {
  return cmsAssets;
}
