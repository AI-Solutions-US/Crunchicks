import { toBase64, type PreparedPhoto } from "./preparePhoto";
import { createProduct } from "./services/catalogAdminService";
import { savePhoto } from "./services/photoService";
import type { ProductCreateInput } from "./types/catalogAdmin.types";

export type AddedProduct = { productId: string; photo: "none" | "saved" | "failed" };

/**
 * Photos that could not be uploaded, by product. They wait here while the
 * browser moves to the product's page, where saving can be tried again.
 */
const unsaved = new Map<string, PreparedPhoto>();

export function unsavedPhoto(productId: string): PreparedPhoto | null {
  return unsaved.get(productId) ?? null;
}

export function forgetUnsavedPhoto(productId: string): void {
  unsaved.delete(productId);
}

/** A photo needs a product ID, so it follows the product; its failure never loses the product. */
export async function addProduct(
  input: ProductCreateInput,
  photo: PreparedPhoto | null,
  api = { createProduct, savePhoto, encode: toBase64 },
): Promise<AddedProduct> {
  const { productId } = await api.createProduct(input);
  if (!photo) return { productId, photo: "none" };
  try {
    const files = await Promise.all(photo.files.map(api.encode));
    await api.savePhoto("product", productId, { altText: input.name, replaces: null, files, aiMade: Boolean(photo.aiMade) });
    return { productId, photo: "saved" };
  } catch {
    unsaved.set(productId, photo);
    return { productId, photo: "failed" };
  }
}
