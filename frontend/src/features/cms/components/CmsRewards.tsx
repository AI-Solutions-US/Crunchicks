import { notFound } from "next/navigation";
import { photosPath } from "../services/photoService";
import { cmsRewardsPath } from "../services/rewardsService";
import { requireStaff, staffRequest } from "../services/staffSession.server";
import type { CmsPhotos } from "../types/photos.types";
import type { RewardsOverview } from "../types/rewards.types";
import { loadCatalog, NoMenu } from "./CmsProducts";
import { RewardCustomers } from "./RewardCustomers";
import { RewardList } from "./RewardList";
import { RewardProgramForm } from "./RewardProgramForm";

/** The rewards settings, and what customers can get for points. */
export async function CmsRewards() {
  const staff = await requireStaff();
  if (staff.role !== "admin") notFound();
  const [catalog, overview, photos] = await Promise.all([
    loadCatalog(),
    staffRequest<RewardsOverview>(cmsRewardsPath),
    staffRequest<CmsPhotos>(photosPath),
  ]);

  return (
    <div className="space-y-6">
      <RewardProgramForm program={overview.program} />
      {catalog ? (
        <RewardList
          rewards={overview.items}
          products={catalog.products}
          prices={overview.prices}
          photos={photos.items.filter((photo) => photo.targetType === "product")}
          pointsPerDollar={overview.program.pointsPerDollar}
        />
      ) : (
        <NoMenu />
      )}
      <RewardCustomers />
    </div>
  );
}
