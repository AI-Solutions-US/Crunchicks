import { connection } from "next/server";
import { FeatureUnavailable } from "@/src/components/shared/FeatureUnavailable";
import { LiveHeroActions } from "../presenters/LiveHeroActions";
import { RewardLevels } from "../presenters/RewardLevels";
import { RewardsPresenter } from "../presenters/RewardsPresenter";
import { rewardsFaq } from "../rewardsFaq";
import { getRewards } from "../services/rewardsService";

/** The program as set up in the CMS. Points cannot be used yet. */
export async function LiveRewards() {
  // On every request, never at build time: admins change the program in the CMS.
  await connection();
  const { items, ...program } = await getRewards();

  if (!program.enabled || items.length === 0) {
    return (
      <FeatureUnavailable
        title="Rewards are coming soon"
        description="You cannot earn or redeem points yet. Create an account now to save your details and see your past orders."
      />
    );
  }

  return (
    <RewardsPresenter pointsPerDollar={program.pointsPerDollar} faqs={rewardsFaq(program)} heroActions={<LiveHeroActions earning={program.earning} levels={items.map((item) => item.points)} />}>
      <RewardLevels rewards={items} />
    </RewardsPresenter>
  );
}
