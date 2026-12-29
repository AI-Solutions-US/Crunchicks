"use client";

import { mockAccount, rewardFreebies, rewardTiers, rewardsFaqs } from "../data/mockRewards";
import { useRewardsAuth } from "../hooks/useRewardsAuth";
import { DemoRewardStack } from "../presenters/DemoRewardStack";
import { DemoHeroActions, DemoSignInDialog } from "../presenters/DemoSignIn";
import { RewardsPresenter } from "../presenters/RewardsPresenter";

const DEMO_POINTS_PER_DOLLAR = 10;

/** The demo page: mock rewards and a simulated account. */
export function RewardsContainer() {
  const auth = useRewardsAuth(mockAccount);

  return (
    <>
      <RewardsPresenter
        pointsPerDollar={DEMO_POINTS_PER_DOLLAR}
        freebies={rewardFreebies}
        faqs={rewardsFaqs}
        heroActions={
          <DemoHeroActions account={auth.account} onOpenSignIn={() => auth.setIsModalOpen(true)} onSignOut={auth.signOut} />
        }
      >
        <DemoRewardStack tiers={rewardTiers} pointsPerDollar={DEMO_POINTS_PER_DOLLAR} />
      </RewardsPresenter>
      {auth.isModalOpen ? (
        <DemoSignInDialog onCloseSignIn={() => auth.setIsModalOpen(false)} onSignIn={auth.simulateSignIn} />
      ) : null}
    </>
  );
}
