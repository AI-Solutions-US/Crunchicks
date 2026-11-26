"use client";

import { useState } from "react";
import type { RewardsAccount } from "../types/rewards.types";

export function useRewardsAuth(initialAccount: RewardsAccount) {
  const [account, setAccount] = useState(initialAccount);
  const [isModalOpen, setIsModalOpen] = useState(false);

  return {
    account,
    isModalOpen,
    setIsModalOpen,
    simulateSignIn: () => { setAccount({ name: "Crunchicks Guest", points: 0, signedIn: true }); setIsModalOpen(false); },
    signOut: () => setAccount(initialAccount),
  };
}

