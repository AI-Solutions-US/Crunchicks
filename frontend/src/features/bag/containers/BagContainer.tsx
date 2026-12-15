"use client";

import { useRouter } from "next/navigation";
import { useToast } from "@/src/components/shared/ToastProvider";
import { useSignupModal } from "@/src/features/signup/hooks/useSignupModal";
import { useBag } from "../hooks/useBag";
import { BagPresenter } from "../presenters/BagPresenter";

export function BagContainer() {
  const router = useRouter();
  const { showToast } = useToast();
  const { openModal } = useSignupModal();
  const bag = useBag();

  return (
    <BagPresenter
      lines={bag.lines}
      selectedStore={bag.selectedStore}
      pickupTime={bag.pickupTime}
      includeUtensils={bag.includeUtensils}
      email={bag.email}
      addOnQuantities={bag.addOnQuantities}
      onClose={() => router.push("/menu")}
      onPickupTimeChange={bag.setPickupTime}
      onIncludeUtensilsChange={bag.setIncludeUtensils}
      onEmailChange={bag.setEmail}
      onQuantityChange={bag.setQuantity}
      onAddAddOn={(addOnId) => {
        bag.addAddOn(addOnId);
        showToast("Added to your bag!");
      }}
      onCondiments={() => showToast("Condiments are not available in this preview.")}
      onSignIn={() => openModal("login")}
    />
  );
}
