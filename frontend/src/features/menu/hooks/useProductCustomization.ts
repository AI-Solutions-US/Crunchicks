"use client";

import { useCallback, useMemo, useState } from "react";
import type {
  CustomizationDraft,
  ModifierOption,
  ProductCustomization,
} from "../types/customization.types";

type UseProductCustomizationOptions = {
  customization: ProductCustomization;
  initialDraft?: CustomizationDraft;
};

function findVariant(
  customization: ProductCustomization,
  selections: CustomizationDraft["selections"],
) {
  const mealGroup = customization.groups.find((group) => group.id === "meal");
  if (!mealGroup) return undefined;

  const selectedId = selections[mealGroup.id]?.[0];
  if (!selectedId) return undefined;

  return mealGroup.options.find((option) => option.id === selectedId)?.variant;
}

function resolveVariantGroups(
  groups: ProductCustomization["groups"],
  selectedOption: ModifierOption | undefined,
) {
  const additionalGroups = selectedOption?.variant?.additionalGroups;
  if (!additionalGroups?.length) return groups;

  const overrides = new Map(additionalGroups.map((group) => [group.id, group]));
  const resolved = groups.map((group) => overrides.get(group.id) ?? group);
  const existingIds = new Set(resolved.map((group) => group.id));

  return [
    ...resolved,
    ...additionalGroups.filter((group) => !existingIds.has(group.id)),
  ];
}

export function useProductCustomization({
  customization,
  initialDraft,
}: UseProductCustomizationOptions) {
  const [draft, setDraft] = useState<CustomizationDraft>({
    quantity: Math.max(1, initialDraft?.quantity ?? 1),
    selections:
      initialDraft?.selections ?? customization.defaultSelections ?? {},
    addOns: initialDraft?.addOns ?? {},
  });

  const selectedMealOption = useMemo(() => {
    const mealGroup = customization.groups.find((group) => group.id === "meal");
    const selectedId = mealGroup ? draft.selections[mealGroup.id]?.[0] : undefined;
    return mealGroup?.options.find((option) => option.id === selectedId);
  }, [customization.groups, draft.selections]);

  const resolvedCustomization = useMemo<ProductCustomization>(() => {
    const variant = findVariant(customization, draft.selections);
    const product = variant
      ? {
          ...customization.product,
          ...(variant.title ? { name: variant.title } : {}),
          ...(variant.price === undefined ? {} : { price: variant.price }),
        }
      : customization.product;

    return {
      ...customization,
      product,
      caloriesLabel: variant?.caloriesLabel ?? customization.caloriesLabel,
      groups: resolveVariantGroups(customization.groups, selectedMealOption),
    };
  }, [customization, draft.selections, selectedMealOption]);

  const selectOption = useCallback(
    (groupId: string, optionId: string, max = 1) => {
      setDraft((current) => {
        const currentSelection = current.selections[groupId] ?? [];
        const isSelected = currentSelection.includes(optionId);
        const nextSelection = isSelected
          ? max > 1
            ? currentSelection.filter((id) => id !== optionId)
            : currentSelection
          : max > 1
            ? currentSelection.length >= max
              ? currentSelection
              : [...currentSelection, optionId]
            : [optionId];

        return {
          ...current,
          selections: {
            ...current.selections,
            [groupId]: nextSelection,
          },
        };
      });
    },
    [],
  );

  const setQuantity = useCallback((quantity: number) => {
    setDraft((current) => ({
      ...current,
      quantity: Math.max(1, Math.min(99, quantity)),
    }));
  }, []);

  const addAddOn = useCallback((addOnId: string) => {
    setDraft((current) => ({
      ...current,
      addOns: {
        ...current.addOns,
        [addOnId]: (current.addOns[addOnId] ?? 0) + 1,
      },
    }));
  }, []);

  const missingGroups = useMemo(
    () =>
      resolvedCustomization.groups
        .filter((group) => group.required)
        .filter((group) => {
          // Count only selections that belong to the group as currently
          // resolved (a variant change can replace a group's options).
          const optionIds = new Set(group.options.map((option) => option.id));
          const selected = (draft.selections[group.id] ?? []).filter((id) =>
            optionIds.has(id),
          );
          return selected.length < group.min;
        })
        .map((group) => group.heading),
    [resolvedCustomization.groups, draft.selections],
  );

  const selectedLabels = useMemo(
    () =>
      resolvedCustomization.groups.flatMap((group) => {
        const selected = draft.selections[group.id] ?? [];
        return group.options
          .filter((option) => selected.includes(option.id))
          .map((option) =>
            group.id === "side" || group.id.startsWith("side-")
              ? `${option.label} Side`
              : option.label,
          );
      }),
    [resolvedCustomization.groups, draft.selections],
  );

  const optionPriceTotal = useMemo(() => {
    if (!customization.applyOptionPriceDeltas) return 0;

    return resolvedCustomization.groups.reduce((sum, group) => {
      const selected = draft.selections[group.id] ?? [];
      return (
        sum +
        group.options
          .filter((option) => selected.includes(option.id))
          .reduce((groupSum, option) => groupSum + (option.priceDelta ?? 0), 0)
      );
    }, 0);
  }, [
    customization.applyOptionPriceDeltas,
    resolvedCustomization.groups,
    draft.selections,
  ]);

  const unitPrice = customization.applyOptionPriceDeltas
    ? Math.round((resolvedCustomization.product.price + optionPriceTotal) * 100) /
      100
    : resolvedCustomization.product.price;
  const total = customization.applyOptionPriceDeltas
    ? Math.round(unitPrice * draft.quantity * 100) / 100
    : resolvedCustomization.product.price * draft.quantity;

  return {
    addAddOn,
    draft,
    missingGroups,
    resolvedCustomization,
    selectedLabels,
    selectOption,
    setQuantity,
    total,
    unitPrice,
  };
}
