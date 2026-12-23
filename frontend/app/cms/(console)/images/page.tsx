import { Suspense } from "react";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { CmsPhotos } from "@/src/features/cms/components/CmsPhotos";
import { getDataSource } from "@/src/lib/api/dataSource";
import { CmsTable } from "@/src/features/cms/components/CmsTable";
import { getCmsAssets } from "@/src/features/cms/services/cmsService";

export default async function CmsImagesPage() {
  if (getDataSource() === "api") {
    return (
      <Suspense fallback={<LoadingState label="Loading photos" />}>
        <CmsPhotos />
      </Suspense>
    );
  }
  const assets = await getCmsAssets();
  return <CmsTable description="Review mock product and promotional assets for publishing readiness." actionLabel="Add media" headers={["Asset", "Type", "Status"]} rows={assets.map((asset) => [asset.name, asset.type, asset.status])} />;
}
