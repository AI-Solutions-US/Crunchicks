import { beforeEach, expect, test, vi } from "vitest";
import { addProduct, forgetUnsavedPhoto, unsavedPhoto } from "./addProduct";
import type { PreparedPhoto } from "./preparePhoto";
import type { CatalogProduct, ProductCreateInput } from "./types/catalogAdmin.types";
import type { CmsPhoto } from "./types/photos.types";

const input: ProductCreateInput = {
  releaseId: "r1",
  name: "Ranch Wrap",
  description: "",
  categoryName: "Wraps",
  variants: [{ name: "Regular", price: "5.99", available: true }],
};
const photo: PreparedPhoto = { files: [new Blob(["x"])], width: 800, height: 600, transparent: false };

function fakeApi() {
  return {
    createProduct: vi.fn(async () => ({ productId: "p1", name: "Ranch Wrap" }) as CatalogProduct),
    savePhoto: vi.fn(async () => ({}) as CmsPhoto),
    encode: vi.fn(async () => "x"),
  };
}

beforeEach(() => forgetUnsavedPhoto("p1"));

test("adds a product without a photo", async () => {
  const api = fakeApi();
  expect(await addProduct(input, null, api)).toEqual({ productId: "p1", photo: "none" });
  expect(api.savePhoto).not.toHaveBeenCalled();
});

test("saves the photo after the product", async () => {
  const api = fakeApi();
  expect(await addProduct(input, photo, api)).toEqual({ productId: "p1", photo: "saved" });
  expect(api.savePhoto).toHaveBeenCalledExactlyOnceWith("product", "p1", {
    altText: "Ranch Wrap",
    replaces: null,
    files: ["x"],
    aiMade: false,
  });
  expect(unsavedPhoto("p1")).toBeNull();
});

test("keeps the product and the photo when the upload fails", async () => {
  const api = fakeApi();
  api.savePhoto.mockRejectedValue(new Error("offline"));
  expect(await addProduct(input, photo, api)).toEqual({ productId: "p1", photo: "failed" });
  expect(unsavedPhoto("p1")).toBe(photo);
});

test("uploads nothing when the product is not created", async () => {
  const api = fakeApi();
  api.createProduct.mockRejectedValue(new Error("name taken"));
  await expect(addProduct(input, photo, api)).rejects.toThrow("name taken");
  expect(api.savePhoto).not.toHaveBeenCalled();
});
