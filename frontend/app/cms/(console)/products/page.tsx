import { Suspense } from "react";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { CmsProducts } from "@/src/features/cms/components/CmsProducts";
import { readRestaurantSelection, type CmsSearchParams } from "@/src/features/cms/components/RestaurantPicker";
import { getDataSource } from "@/src/lib/api/dataSource";
import { CmsTable } from "@/src/features/cms/components/CmsTable";
import { getCmsProducts } from "@/src/features/cms/services/cmsService";

async function LiveProducts({ searchParams }: { searchParams: CmsSearchParams }) {
  return <CmsProducts {...await readRestaurantSelection(searchParams)} />;
}

export default async function CmsProductsPage({ searchParams }: { searchParams: CmsSearchParams }) {
  if (getDataSource() === "api") {
    return (
      <Suspense fallback={<LoadingState label="Loading products" />}>
        <LiveProducts searchParams={searchParams} />
      </Suspense>
    );
  }
  const products = await getCmsProducts();
  return <CmsTable title="Products" description="Review menu products and their publishing state." actionLabel="Add product" headers={["Product", "Category", "Price", "Status"]} rows={products.map((product) => [product.name, product.category, `$${product.price.toFixed(2)}`, product.status])} />;
}
