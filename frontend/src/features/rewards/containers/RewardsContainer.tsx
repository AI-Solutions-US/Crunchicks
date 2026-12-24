"use client";

import { FeatureUnavailable } from "@/src/components/shared/FeatureUnavailable";
import { getDataSource } from "@/src/lib/api/dataSource";
import {
  mockAccount,
  rewardFreebies,
  rewardTiers,
  rewardsFaqs,
} from "../data/mockRewards";
import { useRewardsAuth } from "../hooks/useRewardsAuth";
import { RewardsPresenter } from "../presenters/RewardsPresenter";

export function RewardsContainer() {
  const auth = useRewardsAuth(mockAccount);

  // Points cannot be earned or redeemed yet (issues #37 and #38).
  if (getDataSource() === "api") {
    return (
      <FeatureUnavailable
        title="Rewards are coming soon"
        description="You cannot earn or redeem points yet. Create an account now to save your details and see your past orders."
      />
    );
  }

  return (
    <RewardsPresenter
      account={auth.account}
      tiers={rewardTiers}
      freebies={rewardFreebies}
      faqs={rewardsFaqs}
      isModalOpen={auth.isModalOpen}
      onOpenSignIn={() => auth.setIsModalOpen(true)}
      onCloseSignIn={() => auth.setIsModalOpen(false)}
      onSignIn={auth.simulateSignIn}
      onSignOut={auth.signOut}
    />
  );
}
