"use client";

import {
  mockAccount,
  rewardFreebies,
  rewardTiers,
  rewardsFaqs,
} from "../data/mockRewards";
import { useToast } from "@/src/components/shared/ToastProvider";
import { useAccount } from "@/src/features/account/hooks/useAccount";
import { useSignupModal } from "@/src/features/signup/hooks/useSignupModal";
import { getDataSource } from "@/src/lib/api/dataSource";
import { useRewardsAuth } from "../hooks/useRewardsAuth";
import { RewardsPresenter } from "../presenters/RewardsPresenter";

export function RewardsContainer() {
  const auth = useRewardsAuth(mockAccount);
  const { customer, signOut } = useAccount();
  const { openModal } = useSignupModal();
  const { showToast } = useToast();
  const live = getDataSource() === "api";

  return (
    <RewardsPresenter
      account={
        live
          ? { name: customer?.firstName ?? "", points: null, signedIn: customer !== null }
          : auth.account
      }
      tiers={rewardTiers}
      freebies={rewardFreebies}
      faqs={rewardsFaqs}
      isModalOpen={auth.isModalOpen}
      onOpenSignIn={() => (live ? openModal("login") : auth.setIsModalOpen(true))}
      onCloseSignIn={() => auth.setIsModalOpen(false)}
      onSignIn={auth.simulateSignIn}
      onSignOut={() =>
        live
          ? void signOut().catch(() => showToast("Unable to log out. Please try again."))
          : auth.signOut()
      }
    />
  );
}
