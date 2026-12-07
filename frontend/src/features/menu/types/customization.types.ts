import type { MenuItem } from "./menu.types";

export type CustomizationLayout = "cards" | "radio" | "horizontal-rail";

export type ProductVariant = {
  title?: string;
  price?: number;
  caloriesLabel?: string;
  additionalGroups?: ModifierGroup[];
};

export type ModifierOption = {
  id: string;
  label: string;
  description?: string;
  calories?: number;
  priceDelta?: number;
  art: string;
  variant?: ProductVariant;
};

export type ModifierGroup = {
  id: string;
  heading: string;
  helperText?: string;
  required: boolean;
  min: number;
  max: number;
  layout: CustomizationLayout;
  options: ModifierOption[];
};

export type RecommendedAddOn = ModifierOption & {
  id: string;
};

export type ProductCustomization = {
  product: MenuItem;
  caloriesLabel: string;
  groups: ModifierGroup[];
  recommendedAddOns: RecommendedAddOn[];
};

export type CustomizationDraft = {
  quantity: number;
  selections: Record<string, string[]>;
  addOns: Record<string, number>;
};

export type CustomizationMode = "add" | "edit";
