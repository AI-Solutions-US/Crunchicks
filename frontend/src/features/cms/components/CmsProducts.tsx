import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/src/components/ui/Card";
import { isApiError } from "@/src/lib/api/errors";
import { DEFAULT_DISH, dishFor } from "@/src/features/food-art/dishFor";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { catalogPath, cmsRestaurantsPath } from "../services/catalogAdminService";
import { findPhoto, photosPath } from "../services/photoService";
import { requireStaff, staffRequest } from "../services/staffSession.server";
import type { Catalog, CmsRestaurant } from "../types/catalogAdmin.types";
import { foodStudioPath } from "../services/foodStudioService";
import type { FoodStudio } from "../types/foodStudio.types";
import type { CmsPhotos } from "../types/photos.types";
import { BackLink } from "./BackLink";
import { CmsCatalog } from "./CmsCatalog";
import { PhotoEditor } from "./PhotoEditor";
import { ProductForm } from "./ProductForm";
import { ProductList } from "./ProductList";
import { ProductOptionsEditor } from "./ProductOptionsEditor";
import { RecipeEditor } from "./RecipeEditor";
import type { RestaurantSelection } from "./RestaurantPicker";

/** The current menu, or null when nothing has been imported yet. */
export async function loadCatalog(): Promise<Catalog | null> {
  try {
    return await staffRequest<Catalog>(catalogPath);
  } catch (error) {
    if (isApiError(error) && error.code === "catalog_unavailable") return null;
    throw error;
  }
}

export function NoMenu() {
  return (
    <Card className="p-6 text-sm text-secondary">
      There is no menu yet. Load the first one from CSV files under{" "}
      <Link href="/cms/import" className="font-bold text-brand">Import</Link>.
    </Card>
  );
}

function BackToProducts() {
  return <BackLink href="/cms/products">All products</BackLink>;
}

/** Admins edit the menu; editors see what the storefront serves. */
export async function CmsProducts(selection: RestaurantSelection) {
  const staff = await requireStaff();
  if (staff.role !== "admin") {
    return (
      <div className="space-y-4">
        <p className="text-sm text-secondary">Only administrators can add or edit products.</p>
        <CmsCatalog {...selection} />
      </div>
    );
  }
  const catalog = await loadCatalog();
  return catalog ? <ProductList catalog={catalog} /> : <NoMenu />;
}

export async function CmsNewProduct() {
  const staff = await requireStaff();
  if (staff.role !== "admin") notFound();
  const [catalog, restaurants] = await Promise.all([
    loadCatalog(),
    staffRequest<{ items: CmsRestaurant[] }>(cmsRestaurantsPath),
  ]);
  if (!catalog) return <NoMenu />;

  return (
    <div className="space-y-4">
      <BackToProducts />
      <ProductForm
        releaseId={catalog.releaseId}
        categories={catalog.categories}
        restaurants={restaurants.items.filter((restaurant) => restaurant.hasMenu)}
      />
    </div>
  );
}

export async function CmsEditProduct({ productId, created }: { productId: string; created: boolean }) {
  const staff = await requireStaff();
  if (staff.role !== "admin") notFound();
  const [catalog, photos, studio] = await Promise.all([
    loadCatalog(),
    staffRequest<CmsPhotos>(photosPath),
    staffRequest<FoodStudio>(foodStudioPath),
  ]);
  if (!catalog) return <NoMenu />;
  const product = catalog.products.find((item) => item.productId === productId);
  if (!product) notFound();
  const photo = findPhoto(photos, "product", product.productId);

  return (
    <div className="space-y-4">
      <BackToProducts />
      {created ? (
        <p role="status" className="text-sm text-primary">
          Added. Adjust prices per restaurant under <Link href="/cms/pricing" className="font-bold text-brand">Pricing</Link>.
        </p>
      ) : null}
      <ProductForm key={product.updatedAt} releaseId={catalog.releaseId} categories={catalog.categories} product={product} />
      <Card className="p-6">
        <h2 id="photo" className="scroll-mt-6 text-lg font-bold text-primary">Photo</h2>
        <p className="mb-4 mt-1 text-sm text-secondary">
          Customers see it as soon as it is saved. Without a photo they see the illustration.
        </p>
        <PhotoEditor
          key={product.productId}
          targetType="product"
          targetId={product.productId}
          name={product.name}
          photo={photo}
          storageReady={photos.storageReady}
          placeholder={<FoodIllustration variant={dishFor(product.name) ?? DEFAULT_DISH} className="h-full w-full" />}
        />
      </Card>
      <RecipeEditor
        key={`recipe ${product.productId}`}
        productId={product.productId}
        recipe={studio.recipes.find((recipe) => recipe.productId === product.productId)}
        ingredients={studio.ingredients}
      />
      <ProductOptionsEditor
        releaseId={catalog.releaseId}
        product={product}
        otherProducts={catalog.products.filter((item) => item.productId !== product.productId)}
      />
    </div>
  );
}
