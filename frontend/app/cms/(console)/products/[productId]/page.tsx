import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { CmsEditProduct } from "@/src/features/cms/components/CmsProducts";
import type { CmsSearchParams } from "@/src/features/cms/components/RestaurantPicker";
import { getDataSource } from "@/src/lib/api/dataSource";

type Params = Promise<{ productId: string }>;

async function EditProduct({ params, searchParams }: { params: Params; searchParams: CmsSearchParams }) {
  const [{ productId }, { created, photo }] = await Promise.all([params, searchParams]);
  return (
    <CmsEditProduct
      productId={decodeURIComponent(productId)}
      created={created === "1"}
      photoFailed={photo === "failed"}
    />
  );
}

export default function CmsEditProductPage({ params, searchParams }: { params: Params; searchParams: CmsSearchParams }) {
  if (getDataSource() === "mock") {
    return <Card className="p-6 text-sm text-secondary">This section needs the backend.</Card>;
  }

  return (
    <Suspense fallback={<LoadingState label="Loading the product" />}>
      <EditProduct params={params} searchParams={searchParams} />
    </Suspense>
  );
}
