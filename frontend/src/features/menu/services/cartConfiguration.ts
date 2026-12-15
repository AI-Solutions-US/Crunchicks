import type { CartConfiguration } from "@/src/features/cart/types/cart.types";
import type { CustomizationDraft, ProductCustomization } from "../types/customization.types";
import { VARIANT_GROUP_ID } from "./menuApiMappers";

/**
 * The chosen variant and options by ID, for the backend to price. Only groups
 * of the chosen variant count; the draft may still hold another variant's
 * choices. Undefined for mock products, which have no variants.
 */
export function toCartConfiguration(
  customization: ProductCustomization,
  draft: CustomizationDraft,
): CartConfiguration | undefined {
  const picksVariant = customization.variantId === undefined;
  const variantId =
    customization.variantId ?? draft.selections[VARIANT_GROUP_ID]?.[0];
  if (!variantId) return undefined;

  return {
    productId: customization.product.id,
    variantId,
    selections: customization.groups
      .filter((group) => !(picksVariant && group.id === VARIANT_GROUP_ID))
      .flatMap((group) => {
        const selected = draft.selections[group.id] ?? [];
        return group.options
          .filter((option) => selected.includes(option.id))
          .map((option) => ({ groupId: group.id, optionId: option.id, quantity: 1 }));
      }),
  };
}
