"use client";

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
