import { CmsDemoOnly } from "@/src/features/cms/components/CmsDemoOnly";
import { getDataSource } from "@/src/lib/api/dataSource";
import { CmsTable } from "@/src/features/cms/components/CmsTable";
import { getCmsAssets } from "@/src/features/cms/services/cmsService";

export default async function CmsImagesPage() {
  if (getDataSource() === "api") return <CmsDemoOnly title="Images">{null}</CmsDemoOnly>;
  const assets = await getCmsAssets();
  return <CmsTable title="Images & media" description="Review mock product and promotional assets for publishing readiness." actionLabel="Add media" headers={["Asset", "Type", "Status"]} rows={assets.map((asset) => [asset.name, asset.type, asset.status])} />;
}
