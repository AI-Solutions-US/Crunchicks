import { Suspense } from "react";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { CmsCatalog } from "@/src/features/cms/components/CmsCatalog";
import { getDataSource } from "@/src/lib/api/dataSource";
import { CmsTable } from "@/src/features/cms/components/CmsTable";
import { getCmsProducts } from "@/src/features/cms/services/cmsService";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function LiveProducts({ searchParams }: { searchParams: SearchParams }) {
  const { q, restaurant } = await searchParams;
  return (
    <CmsCatalog
      query={typeof q === "string" ? q.slice(0, 120) : undefined}
      restaurantId={typeof restaurant === "string" && restaurant ? restaurant : undefined}
    />
  );
}

export default async function CmsProductsPage({ searchParams }: { searchParams: SearchParams }) {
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
