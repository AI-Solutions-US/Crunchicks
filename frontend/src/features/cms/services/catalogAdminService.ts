import { apiRequest } from "@/src/lib/api/client";
import type {
  Catalog,
  CatalogProduct,
  CmsRestaurant,
  PriceInput,
  ProductCreateInput,
  ProductOptionsInput,
  ProductStatus,
  ProductUpdateInput,
  RestaurantCreateInput,
  RestaurantInput,
  RestaurantPrices,
} from "../types/catalogAdmin.types";

/**
 * Admin-only CMS edits of single restaurants, products, and prices. Server
 * pages read with `staffRequest` and these paths; client forms write with the
 * functions below. The API checks the session and role on every call.
 */

export const catalogPath = "/api/v1/cms/catalog";
export const cmsRestaurantsPath = "/api/v1/cms/restaurants";

export function cmsRestaurantPath(restaurantId: string) {
  return `${cmsRestaurantsPath}/${encodeURIComponent(restaurantId)}`;
}

export function restaurantPricesPath(restaurantId: string) {
  return `${cmsRestaurantPath(restaurantId)}/prices`;
}

function productPath(productId: string) {
  return `/api/v1/cms/products/${encodeURIComponent(productId)}`;
}

export function getCatalog(): Promise<Catalog> {
  return apiRequest(catalogPath);
}

export function createProduct(input: ProductCreateInput): Promise<CatalogProduct> {
  return apiRequest("/api/v1/cms/products", { method: "POST", body: input });
}

export function updateProduct(productId: string, input: ProductUpdateInput): Promise<CatalogProduct> {
  return apiRequest(productPath(productId), { method: "PUT", body: input });
}

export function setProductStatus(
  product: CatalogProduct,
  releaseId: string,
  status: ProductStatus,
): Promise<CatalogProduct> {
  return apiRequest(`${productPath(product.productId)}/status`, {
    method: "PUT",
    body: { releaseId, updatedAt: product.updatedAt, status },
  });
}

export function saveProductOptions(productId: string, input: ProductOptionsInput): Promise<CatalogProduct> {
  return apiRequest(`${productPath(productId)}/options`, { method: "PUT", body: input });
}

export function savePrices(
  restaurantId: string,
  input: { releaseId: string; applyToAllRestaurants: boolean; prices: PriceInput[] },
): Promise<RestaurantPrices> {
  return apiRequest(restaurantPricesPath(restaurantId), { method: "PUT", body: input });
}

export function createRestaurant(input: RestaurantCreateInput): Promise<CmsRestaurant> {
  return apiRequest(cmsRestaurantsPath, { method: "POST", body: input });
}

export function updateRestaurant(
  restaurantId: string,
  input: RestaurantInput & { updatedAt: string },
): Promise<CmsRestaurant> {
  return apiRequest(cmsRestaurantPath(restaurantId), { method: "PUT", body: input });
}
