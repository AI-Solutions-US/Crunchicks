import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/src/components/ui/Card";
import { dishFor } from "@/src/features/food-art/dishFor";
import { isApiError } from "@/src/lib/api/errors";
import { catalogPath, cmsRestaurantsPath } from "../services/catalogAdminService";
import { findPhoto, photosPath } from "../services/photoService";
import { choiceListsPath } from "../services/sharedChoicesService";
import { requireStaff, staffRequest } from "../services/staffSession.server";
import type { Catalog, CmsRestaurant } from "../types/catalogAdmin.types";
import { foodStudioPath } from "../services/foodStudioService";
import type { FoodStudio } from "../types/foodStudio.types";
import type { CmsPhotos } from "../types/photos.types";
import type { ChoiceList } from "../types/sharedChoices.types";
import { BackLink } from "./BackLink";
import { CmsCatalog } from "./CmsCatalog";
import { PhotoEditor } from "./PhotoEditor";
import { ProductForm } from "./ProductForm";
import { ProductList } from "./ProductList";
import { ProductOptionsEditor } from "./ProductOptionsEditor";
import { ProductPicture } from "./ProductPicture";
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
  const [catalog, photos] = await Promise.all([loadCatalog(), staffRequest<CmsPhotos>(photosPath)]);
  return catalog ? <ProductList catalog={catalog} photos={photos.items} /> : <NoMenu />;
}

export async function CmsNewProduct() {
  const staff = await requireStaff();
  if (staff.role !== "admin") notFound();
  const [catalog, restaurants, photos] = await Promise.all([
    loadCatalog(),
    staffRequest<{ items: CmsRestaurant[] }>(cmsRestaurantsPath),
    staffRequest<CmsPhotos>(photosPath),
  ]);
  if (!catalog) return <NoMenu />;

  return (
    <div className="space-y-4">
      <BackToProducts />
      <ProductForm
        releaseId={catalog.releaseId}
        categories={catalog.categories}
        restaurants={restaurants.items.filter((restaurant) => restaurant.hasMenu)}
        storageReady={photos.storageReady}
      />
    </div>
  );
}

export async function CmsEditProduct({
  productId,
  created,
  photoFailed,
}: {
  productId: string;
  created: boolean;
  /** The product was added, but its photo was not saved. */
  photoFailed: boolean;
}) {
  const staff = await requireStaff();
  if (staff.role !== "admin") notFound();
  const [catalog, photos, studio, lists] = await Promise.all([
    loadCatalog(),
    staffRequest<CmsPhotos>(photosPath),
    staffRequest<FoodStudio>(foodStudioPath),
    staffRequest<{ items: ChoiceList[] }>(choiceListsPath),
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
      {photoFailed && !photo ? (
        <p role="alert" className="text-sm text-error">
          The product was added, but its photo was not saved. <a href="#photo" className="font-bold underline">Try again below.</a>
        </p>
      ) : null}
      <ProductForm
        key={product.updatedAt}
        releaseId={catalog.releaseId}
        categories={catalog.categories}
        product={product}
        photo={photo}
      />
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
          description={product.description}
          drawing={dishFor(product.name)}
          photo={photo}
          storageReady={photos.storageReady}
          placeholder={<ProductPicture name={product.name} photo={null} className="h-full w-full" />}
        />
      </Card>
      <RecipeEditor
        key={`recipe ${product.productId}`}
        product={product}
        recipe={studio.recipes.find((recipe) => recipe.productId === product.productId)}
        studio={studio}
        photo={photo?.files}
      />
      <ProductOptionsEditor
        releaseId={catalog.releaseId}
        product={product}
        otherProducts={catalog.products.filter((item) => item.productId !== product.productId)}
        lists={lists.items}
        studio={studio}
      />
    </div>
  );
}
