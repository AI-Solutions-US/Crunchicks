import type { CmsAsset, CmsProduct, CmsPromotion } from "../types/cms.types";

export const cmsProducts: CmsProduct[] = [
  { id: "classic-sandwich", name: "Classic Chicken Sandwich", category: "Sandwiches", price: 5.99, status: "Published" },
  { id: "signature-3", name: "3Pc Signature Chicken", category: "Signature Chicken", price: 8.99, status: "Published" },
  { id: "honey-biscuit", name: "Honey Chicken Biscuit", category: "Limited Time Items", price: 4.99, status: "Draft" },
];

export const cmsPromotions: CmsPromotion[] = [
  { id: "summer-combo", name: "Summer combo", placement: "Home hero", status: "Active" },
  { id: "family-offer", name: "Family meal offer", placement: "Menu banner", status: "Scheduled" },
];

export const cmsAssets: CmsAsset[] = [
  { id: "asset-sandwich", name: "classic-sandwich.jpg", type: "Product image", status: "Ready" },
  { id: "asset-hero", name: "summer-hero.jpg", type: "Banner", status: "Needs review" },
];
