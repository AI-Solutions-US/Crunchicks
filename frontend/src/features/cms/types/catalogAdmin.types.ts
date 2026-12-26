/** Wire types for `backend/app/features/catalog_admin/schemas.py`. Money is decimal text. */

export type CatalogCategory = { id: string; name: string };

export type CatalogVariant = {
  variantId: string;
  name: string;
  /** Titles of the variant's option groups. */
  optionGroups: string[];
};

export type CatalogOption = {
  optionId: string;
  name: string;
  /** Extra price such as "1.00"; null for none. */
  priceAdjustment: string | null;
  defaultSelected: boolean;
};

/** One option group, with the variants that ask it. */
export type CatalogOptionGroup = {
  groupId: string;
  title: string;
  minSelect: number;
  maxSelect: number;
  variantIds: string[];
  /** The shared list the choices come from; null for its own choices. */
  listId: string | null;
  options: CatalogOption[];
};

export type ProductStatus = "active" | "hidden";

export type CatalogProduct = {
  productId: string;
  name: string;
  description: string;
  categoryId: string;
  displayOrder: number;
  status: ProductStatus;
  updatedAt: string;
  variants: CatalogVariant[];
  /** Option groups in display order. */
  groups: CatalogOptionGroup[];
};

export type Catalog = {
  releaseId: string;
  categories: CatalogCategory[];
  products: CatalogProduct[];
};

export type NewVariantInput = { name: string; price: string; available: boolean };

export type ProductCreateInput = {
  releaseId: string;
  name: string;
  description: string;
  categoryName: string;
  variants: NewVariantInput[];
  /** Empty or missing: every restaurant on the menu. */
  restaurantIds?: string[];
};

export type VariantEditInput = {
  /** Missing for a new variant, which then needs a price. */
  variantId?: string;
  name: string;
  price?: string;
  available?: boolean;
};

export type ProductUpdateInput = {
  releaseId: string;
  updatedAt: string;
  name: string;
  description: string;
  categoryName: string;
  displayOrder?: number;
  variants: VariantEditInput[];
};

/** IDs are null for new groups and choices. */
export type OptionInput = Omit<CatalogOption, "optionId"> & { optionId: string | null };

export type OptionGroupInput = Omit<CatalogOptionGroup, "groupId" | "options"> & {
  groupId: string | null;
  options: OptionInput[];
};

export type ProductOptionsInput = {
  releaseId: string;
  updatedAt: string;
  /** Every group of the product, in display order; replaces them all. */
  groups: OptionGroupInput[];
};

export type PriceRow = {
  productId: string;
  productName: string;
  productStatus: ProductStatus;
  variantId: string;
  variantName: string;
  /** Null when the restaurant does not sell this variant. */
  price: string | null;
  available: boolean;
};

export type RestaurantPrices = {
  restaurantId: string;
  restaurantName: string;
  releaseId: string;
  items: PriceRow[];
};

export type PriceInput = { variantId: string; price: string; available: boolean };

export type CmsRestaurant = {
  id: string;
  name: string;
  status: "open" | "closed";
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  timezone: string;
  latitude: number | null;
  longitude: number | null;
  hoursText: string;
  pickup: boolean;
  delivery: boolean;
  /** False until the restaurant is on a menu (copied, imported, or priced). */
  hasMenu: boolean;
  updatedAt: string;
};

export type RestaurantInput = Omit<CmsRestaurant, "id" | "hasMenu" | "updatedAt">;

export type RestaurantCreateInput = RestaurantInput & {
  id?: string;
  copyMenuFrom?: string;
};
