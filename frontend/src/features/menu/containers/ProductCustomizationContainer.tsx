"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/src/components/shared/ToastProvider";
import { useSharedCart } from "@/src/features/cart/hooks/useCart";
import { toCartConfiguration } from "../services/cartConfiguration";
import { useProductCustomization } from "../hooks/useProductCustomization";
import { ProductCustomizationPresenter } from "../components/ProductCustomizationPresenter";
import type {
  CustomizationDraft,
  CustomizationMode,
  ProductCustomization,
} from "../types/customization.types";

type ProductCustomizationContainerProps = {
  customization: ProductCustomization;
  mode: CustomizationMode;
  cartLineId?: string;
  callbackUrl?: string;
  closeMode?: "navigate" | "back";
};

export function ProductCustomizationContainer({
  customization,
  mode,
  cartLineId,
  callbackUrl,
  closeMode = "navigate",
}: ProductCustomizationContainerProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const { addItem, items, updateItem } = useSharedCart();
  const [showValidation, setShowValidation] = useState(false);

  const cartLine = cartLineId
    ? items.find((item) => item.id === cartLineId)
    : undefined;

  const initialDraft: CustomizationDraft | undefined = cartLine
    ? {
        quantity: cartLine.quantity,
        selections: cartLine.selections ?? {},
        addOns: cartLine.addOns ?? {},
      }
    : undefined;

  const customizationState = useProductCustomization({
    customization,
    initialDraft,
  });
  const product = customizationState.resolvedCustomization.product;

  const isUnavailable = product.available === false;

  function handleSubmit() {
    if (isUnavailable) return;

    if (customizationState.missingGroups.length > 0) {
      setShowValidation(true);
      return;
    }

    const configuredItem = {
      menuItemId: product.id,
      name: product.name,
      description: product.description,
      unitPrice: customizationState.unitPrice,
      art: product.art,
      photo: product.photo,
      quantity: customizationState.draft.quantity,
      customizationLines: customizationState.selectedLabels,
      selections: customizationState.draft.selections,
      addOns: customizationState.draft.addOns,
      configuration: toCartConfiguration(
        customizationState.resolvedCustomization,
        customizationState.draft,
      ),
    };

    if (mode === "edit" && cartLineId) {
      updateItem(cartLineId, configuredItem);
      showToast("Bag updated.");
    } else {
      addItem(configuredItem);
      showToast(`${product.name} added to bag.`);
    }

    if (closeMode === "back") {
      router.back();
      return;
    }

    router.push(callbackUrl ?? "/bag");
  }

  function handleAddAddOn(addOnId: string) {
    customizationState.addAddOn(addOnId);
    showToast("Added to your bag!");
  }

  return (
    <ProductCustomizationPresenter
      customization={customizationState.resolvedCustomization}
      draft={customizationState.draft}
      mode={mode}
      total={customizationState.total}
      selectedLabels={customizationState.selectedLabels}
      missingGroups={
        showValidation ? customizationState.missingGroups : []
      }
      onSelectOption={(groupId, optionId, max) => {
        customizationState.selectOption(groupId, optionId, max);
        setShowValidation(false);
      }}
      onQuantityChange={customizationState.setQuantity}
      onAddAddOn={handleAddAddOn}
      onSubmit={handleSubmit}
      onDismissValidation={() => setShowValidation(false)}
    />
  );
}
