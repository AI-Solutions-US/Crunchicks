import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/src/components/ui/Card";
import { isApiError } from "@/src/lib/api/errors";
import { catalogPath, cmsRestaurantsPath } from "../services/catalogAdminService";
import { requireStaff, staffRequest } from "../services/staffSession.server";
import type { Catalog, CmsRestaurant } from "../types/catalogAdmin.types";
import { CmsCatalog } from "./CmsCatalog";
import { ProductForm } from "./ProductForm";
import { ProductList } from "./ProductList";
import { ProductOptionsEditor } from "./ProductOptionsEditor";
import type { RestaurantSelection } from "./RestaurantPicker";

/** The current menu, or null when nothing has been imported yet. */
async function loadCatalog(): Promise<Catalog | null> {
  try {
    return await staffRequest<Catalog>(catalogPath);
  } catch (error) {
    if (isApiError(error) && error.code === "catalog_unavailable") return null;
    throw error;
  }
}

function NoMenu() {
  return (
    <Card className="p-6 text-sm text-secondary">
      There is no menu yet. Load the first one from CSV files under{" "}
      <Link href="/cms/import" className="font-bold text-brand">Import</Link>.
    </Card>
  );
}

function BackToProducts() {
  return (
    <Link href="/cms/products" className="text-sm font-bold text-brand">
      ← All products
    </Link>
  );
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
  const catalog = await loadCatalog();
  if (!catalog) return <NoMenu />;
  const product = catalog.products.find((item) => item.productId === productId);
  if (!product) notFound();

  return (
    <div className="space-y-4">
      <BackToProducts />
      {created ? (
        <p role="status" className="text-sm text-primary">
          Added. Adjust prices per restaurant under <Link href="/cms/pricing" className="font-bold text-brand">Pricing</Link>.
        </p>
      ) : null}
      <ProductForm key={product.updatedAt} releaseId={catalog.releaseId} categories={catalog.categories} product={product} />
      <ProductOptionsEditor
        releaseId={catalog.releaseId}
        product={product}
        otherProducts={catalog.products.filter((item) => item.productId !== product.productId)}
      />
    </div>
  );
}
