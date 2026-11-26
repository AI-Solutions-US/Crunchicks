import { CmsTable } from "@/src/features/cms/components/CmsTable";
import { getCmsPromotions } from "@/src/features/cms/services/cmsService";

export default async function CmsPromotionsPage() {
  const promotions = await getCmsPromotions();
  return <CmsTable title="Promotions" description="Review mock promotional placements and availability state." actionLabel="Add promotion" headers={["Promotion", "Placement", "Status"]} rows={promotions.map((promotion) => [promotion.name, promotion.placement, promotion.status])} />;
}
