import Link from "next/link";
import { notFound } from "next/navigation";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { PhotoImage } from "@/src/components/shared/PhotoImage";
import { Card } from "@/src/components/ui/Card";
import { DEFAULT_DISH, dishFor } from "@/src/features/food-art/dishFor";
import { findPhoto, photosPath } from "../services/photoService";
import { requireStaff, staffRequest } from "../services/staffSession.server";
import type { CmsPhotos as Photos } from "../types/photos.types";
import { loadCatalog, NoMenu } from "./CmsProducts";
import { PhotoEditor } from "./PhotoEditor";

/** Which products still need a photo, and the photos of the categories. */
export async function CmsPhotos() {
  const staff = await requireStaff();
  if (staff.role !== "admin") notFound();
  const [catalog, photos] = await Promise.all([loadCatalog(), staffRequest<Photos>(photosPath)]);
  if (!catalog) return <NoMenu />;

  const products = catalog.products
    .filter((product) => product.status !== "hidden")
    .map((product) => ({ ...product, photo: findPhoto(photos, "product", product.productId) }));
  const done = products.filter((product) => product.photo).length;

  return (
    <div className="space-y-6">
      {photos.storageReady ? null : (
        <Card className="p-5 text-sm text-primary">
          Photo storage is not switched on yet, so photos cannot be saved. Turn on R2 in the Cloudflare dashboard, then
          deploy the site again.
        </Card>
      )}
      <p className="text-sm text-secondary">
        Customers see a photo as soon as it is saved. Items without one show an illustration. A category without its own
        photo shows its first product.
      </p>

      <Card className="p-5">
        <h2 className="flex flex-wrap justify-between gap-2 text-lg font-bold text-primary">
          Products
          <span className="text-sm font-normal tabular-nums text-secondary">
            {done} of {products.length} have a photo
          </span>
        </h2>
        <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {products.map((product) => (
            <li key={product.productId}>
              <Link
                href={`/cms/products/${encodeURIComponent(product.productId)}#photo`}
                className="block rounded-lg text-sm hover:text-brand"
              >
                <span className="block aspect-square overflow-hidden rounded-lg bg-surface">
                  {product.photo ? (
                    <PhotoImage
                      files={product.photo.files}
                      sizes="(min-width: 1024px) 14rem, 50vw"
                      className="h-full w-full"
                      fallback={<FoodIllustration variant={dishFor(product.name) ?? DEFAULT_DISH} className="h-full w-full" />}
                    />
                  ) : (
                    <FoodIllustration variant={dishFor(product.name) ?? DEFAULT_DISH} className="h-full w-full opacity-40 grayscale" />
                  )}
                </span>
                <span className="mt-2 block font-bold">{product.name}</span>
                <span className="block text-secondary">{product.photo ? "Has a photo" : "No photo"}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="divide-y divide-border">
        <h2 className="p-5 text-lg font-bold text-primary">Categories</h2>
        {catalog.categories.map((category) => {
          const photo = findPhoto(photos, "category", category.id);
          return (
            <details key={category.id}>
              <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-4 px-5 text-sm font-bold text-primary hover:bg-surface">
                {category.name}
                <span className="font-normal text-secondary">{photo ? "Has a photo" : "No photo"}</span>
              </summary>
              <div className="p-5 pt-3">
                <PhotoEditor
                  key={category.id}
                  targetType="category"
                  targetId={category.id}
                  name={category.name}
                  photo={photo}
                  storageReady={photos.storageReady}
                  placeholder={
                    <span className="grid h-full place-items-center text-sm text-secondary">No photo</span>
                  }
                />
              </div>
            </details>
          );
        })}
      </Card>
    </div>
  );
}
