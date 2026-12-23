import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  FoodIllustration,
  explodableVariants,
} from "@/src/components/shared/FoodIllustration";
import { Icon } from "@/src/components/shared/Icon";
import { QuantityStepper } from "@/src/components/ui/QuantityStepper";
import type {
  CustomizationDraft,
  CustomizationMode,
  ModifierGroup,
  ModifierOption,
  ProductCustomization,
} from "../types/customization.types";

type ProductCustomizationPresenterProps = {
  customization: ProductCustomization;
  draft: CustomizationDraft;
  mode: CustomizationMode;
  total: number;
  selectedLabels: string[];
  missingGroups: string[];
  onSelectOption: (groupId: string, optionId: string, max: number) => void;
  onQuantityChange: (quantity: number) => void;
  onAddAddOn: (addOnId: string) => void;
  onSubmit: () => void;
  onDismissValidation: () => void;
};

function formatDelta(priceDelta?: number) {
  return priceDelta ? `+$${priceDelta.toFixed(2)}` : null;
}

function OptionCard({
  option,
  group,
  selected,
  onSelect,
}: {
  option: ModifierOption;
  group: ModifierGroup;
  selected: boolean;
  onSelect: () => void;
}) {
  const delta = formatDelta(option.priceDelta);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${option.label}${option.calories ? `, ${option.calories} calories` : ""}${delta ? `, ${delta}` : ""}`}
      className={`relative flex shrink-0 flex-col items-center rounded-lg border p-2 text-center transition-colors ${
        group.layout === "cards"
          ? "min-h-[118px] w-full justify-between"
          : "w-[150px] justify-between"
      } ${selected ? "border-brand bg-cream" : "border-border bg-white hover:border-brand hover:bg-surface-soft"}`}
    >
      {selected ? (
        <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-brand text-white">
          <Icon name="check" className="h-3 w-3" />
        </span>
      ) : null}
      <FoodIllustration variant={option.art} className="h-12 w-[76px] bg-white" />
      <span className="mt-1 text-xs font-bold leading-4 text-primary">
        {option.label}
      </span>
      {option.description ? (
        <span className="mt-0.5 text-[11px] leading-4 text-secondary">
          {option.description}
        </span>
      ) : null}
      <span className="mt-1 text-[11px] text-secondary">
        {option.calories ? `${option.calories} Cal` : ""}
        {option.calories && delta ? " ∙ " : ""}
        {delta ? <span className="font-bold text-brand">{delta}</span> : null}
      </span>
    </button>
  );
}

function ModifierSection({
  group,
  selection,
  onSelectOption,
}: {
  group: ModifierGroup;
  selection: string[];
  onSelectOption: (groupId: string, optionId: string, max: number) => void;
}) {
  return (
    <section className="mt-7 border-t border-border pt-6">
      <h2 className="text-lg font-bold text-primary">{group.heading}</h2>
      {group.helperText ? (
        <p className="mt-1 text-sm text-secondary">{group.helperText}</p>
      ) : null}

      {group.layout === "radio" ? (
        <div
          className="mt-4 grid grid-cols-2 gap-3"
          role="radiogroup"
          aria-label={group.helperText ?? group.heading}
        >
          {group.options.map((option) => {
            const selected = selection.includes(option.id);
            const delta = formatDelta(option.priceDelta);
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onSelectOption(group.id, option.id, group.max)}
                className={`min-h-11 rounded-full border text-sm font-bold transition-colors ${
                  selected
                    ? "border-brand bg-brand text-white"
                    : "border-border bg-white text-primary hover:border-brand"
                }`}
              >
                {option.label}
                {delta ? (
                  <span className={`ml-1.5 ${selected ? "" : "text-brand"}`}>{delta}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : group.layout === "cards" ? (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {group.options.map((option) => (
            <OptionCard
              key={option.id}
              option={option}
              group={group}
              selected={selection.includes(option.id)}
              onSelect={() => onSelectOption(group.id, option.id, group.max)}
            />
          ))}
        </div>
      ) : (
        <div className="hide-scrollbar mt-4 flex gap-3 overflow-x-auto pb-2">
          {group.options.map((option) => (
            <OptionCard
              key={option.id}
              option={option}
              group={group}
              selected={selection.includes(option.id)}
              onSelect={() => onSelectOption(group.id, option.id, group.max)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function ProductCustomizationPresenter({
  customization,
  draft,
  mode,
  total,
  selectedLabels,
  missingGroups,
  onSelectOption,
  onQuantityChange,
  onAddAddOn,
  onSubmit,
  onDismissValidation,
}: ProductCustomizationPresenterProps) {
  const okayRef = useRef<HTMLButtonElement>(null);
  const [exploded, setExploded] = useState(false);
  const canExplode = explodableVariants.includes(customization.product.art);

  useEffect(() => {
    if (missingGroups.length > 0) okayRef.current?.focus();
  }, [missingGroups.length]);

  const isUnavailable = customization.product.available === false;
  const ctaLabel = isUnavailable
    ? "Currently Unavailable"
    : mode === "edit"
      ? `Update - $${total.toFixed(2)}`
      : `Add to Bag - $${total.toFixed(2)}`;

  return (
    <>
      <div className="relative h-44 shrink-0 bg-white md:h-64 min-[1440px]:h-[288px]">
        <FoodIllustration
          variant={customization.product.art}
          className="h-full w-full bg-white [&_svg]:scale-110"
          exploded={canExplode && exploded}
        />
        {canExplode ? (
          <button
            type="button"
            onClick={() => setExploded((value) => !value)}
            aria-pressed={exploded}
            className="absolute bottom-3 left-3 min-h-9 rounded-full border border-brand bg-white px-4 text-xs font-bold text-brand shadow-sm transition-colors hover:bg-brand hover:text-white aria-pressed:bg-brand aria-pressed:text-white"
          >
            {exploded ? "Assembled view" : "Exploded view"}
          </button>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-8 pt-4 md:px-8">
        <h1
          id="menu-picker-title"
          className="text-center text-2xl font-bold text-primary md:text-[30px]"
        >
          {customization.product.name}
        </h1>
        <p className="mt-2 text-center text-sm font-bold text-secondary">
          {isUnavailable ? (
            "Not available at this restaurant"
          ) : (
            <>
              ${customization.product.price.toFixed(2)}
              {customization.caloriesLabel
                ? ` ∙ ${customization.caloriesLabel}`
                : null}
            </>
          )}
        </p>
        <p className="mx-auto mt-4 max-w-2xl text-center text-sm leading-6 text-secondary">
          {customization.product.description}
        </p>

        {customization.groups.map((group) => (
          <ModifierSection
            key={group.id}
            group={group}
            selection={draft.selections[group.id] ?? []}
            onSelectOption={onSelectOption}
          />
        ))}

        {customization.recommendedAddOns.length > 0 ? (
        <section className="mt-7 border-t border-border pt-6">
          <h2 className="text-lg font-bold text-primary">Recommended for You</h2>
          <div className="hide-scrollbar mt-4 flex gap-3 overflow-x-auto pb-2">
            {customization.recommendedAddOns.map((addOn) => (
              <div
                key={addOn.id}
                className="flex w-[150px] shrink-0 flex-col rounded-lg border border-border bg-white p-2"
              >
                <FoodIllustration variant={addOn.art} className="h-12 w-[76px] bg-white" />
                <p className="mt-1 text-xs font-bold leading-4 text-primary">
                  {addOn.label}
                </p>
                <p className="mt-1 text-[11px] text-secondary">
                  {addOn.calories} Cal ∙{" "}
                  <span className="font-bold text-brand">
                    {formatDelta(addOn.priceDelta)}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => onAddAddOn(addOn.id)}
                  aria-label={`Add one ${addOn.label} to your bag?`}
                  className="mt-2 grid h-7 w-7 place-items-center rounded-full bg-brand text-white transition-colors hover:bg-brand-dark"
                >
                  <Icon name="plus" className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
        ) : null}

        {selectedLabels.length > 0 ? (
          <section className="mt-7 rounded-lg bg-surface p-4">
            <h2 className="text-sm font-bold text-primary">Your selections</h2>
            <ul className="mt-2 space-y-1 text-sm text-secondary">
              {selectedLabels.map((label) => (
                <li key={label}>{label}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <details className="mt-7 border-t border-border pt-6">
          <summary className="flex cursor-pointer items-center justify-between font-bold text-primary">
            Nutrition and Allergen Information
            <Icon name="chevron-down" className="h-4 w-4" />
          </summary>
          <p className="mt-3 text-sm leading-6 text-secondary">
            Nutrition values vary by restaurant and customization. 2,000 calories
            a day is used for general nutrition advice, but calorie needs vary.
          </p>
        </details>

        <section className="mt-6 border-t border-border pt-6">
          <h2 className="text-lg font-bold text-primary">Additional Information</h2>
          <p className="mt-2 text-sm leading-6 text-secondary">
            Product availability, prices, offers and discounts may vary from
            restaurant to restaurant. This is a frontend preview, so no order is
            placed and no payment is processed.
          </p>
          <p className="mt-3 text-sm leading-6 text-secondary">
            For additional nutrition or allergen information,{" "}
            <Link
              href="/nutritional-information"
              className="font-bold text-brand underline"
            >
              click here
            </Link>
            .
          </p>
        </section>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-white px-5 py-4 md:px-8">
        <QuantityStepper
          value={draft.quantity}
          onChange={onQuantityChange}
          compact
          label="Product quantity"
        />
        <button
          type="button"
          onClick={onSubmit}
          disabled={isUnavailable}
          className="min-h-12 flex-1 rounded-full bg-brand px-6 text-sm font-bold text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-border disabled:text-secondary"
        >
          {ctaLabel}
        </button>
      </div>

      {missingGroups.length > 0 ? (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-primary/50 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="customization-error-title"
            className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-2xl"
          >
            <h2
              id="customization-error-title"
              className="text-xl font-bold text-primary"
            >
              Wait! You&apos;re missing items
            </h2>
            <p className="mt-2 text-sm text-secondary">
              Please complete your selections before adding to bag.
            </p>
            <p className="mt-2 text-xs font-bold text-brand">
              {missingGroups.join(", ")}
            </p>
            <button
              ref={okayRef}
              type="button"
              onClick={onDismissValidation}
              className="mt-5 min-h-11 w-full rounded-full bg-brand px-6 text-sm font-bold text-white"
            >
              Okay
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
