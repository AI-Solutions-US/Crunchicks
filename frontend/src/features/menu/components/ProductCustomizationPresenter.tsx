import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { DishPicture } from "@/src/components/shared/DishPicture";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { PhotoImage } from "@/src/components/shared/PhotoImage";
import { Icon } from "@/src/components/shared/Icon";
import { QuantityStepper } from "@/src/components/ui/QuantityStepper";
import { canOpen, composeDish } from "@/src/features/food-art/composeDish";
import { dishIdOf } from "@/src/features/food-art/dishFor";
import { hasDishPhoto } from "@/src/features/food-art/dishPhotos";
import { LiveDish } from "@/src/features/food-art/LiveDish";
import type {
  CustomizationDraft,
  CustomizationMode,
  ModifierGroup,
  ModifierOption,
  ProductCustomization,
} from "../types/customization.types";
import { choicesLeftText } from "../services/choicesLeft";
import { VARIANT_GROUP_ID } from "../services/menuApiMappers";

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
  short = false,
  onSelect,
}: {
  option: ModifierOption;
  group: ModifierGroup;
  selected: boolean;
  /** No choice of this question has a picture. */
  short?: boolean;
  onSelect: () => void;
}) {
  const delta = formatDelta(option.priceDelta);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${option.label}${option.description ? `, ${option.description}` : ""}${option.calories ? `, ${option.calories} calories` : ""}${delta ? `, ${delta}` : ""}`}
      className={`relative flex shrink-0 flex-col items-center rounded-lg border p-2 text-center transition-colors ${
        group.layout === "cards"
          ? `${short ? "min-h-14" : "min-h-[118px]"} w-full justify-between`
          : "w-[150px] justify-between"
      } ${selected ? "border-brand bg-cream" : "border-border bg-white hover:border-brand hover:bg-surface-soft"}`}
    >
      {selected ? (
        <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-brand text-white">
          <Icon name="check" className="h-3 w-3" />
        </span>
      ) : null}
      {option.plain ? null : (
        <DishPicture photo={option.photo} fit={option.kind ? "contain" : "cover"} sizes="14rem" variant={option.art} className="h-20 w-full rounded" />
      )}
      <span className={`${option.plain ? "my-auto" : "mt-1"} text-xs font-bold leading-4 text-primary`}>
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
  // A saved bag may hold a choice the question no longer offers.
  const chosen = group.options.filter((option) => selection.includes(option.id)).length;

  return (
    <section className="mt-7 border-t border-border pt-6">
      <h2 className="text-lg font-bold text-primary">{group.heading}</h2>
      {group.helperText ? (
        <p className="mt-1 text-sm text-secondary">
          {group.helperText}
          {group.max > 1 && chosen > 0 ? (
            <span className="font-bold text-primary"> · {choicesLeftText(chosen, group.min, group.max)}</span>
          ) : null}
        </p>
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
                className={`flex min-h-14 items-center gap-2 rounded-lg border px-3 text-left text-sm font-bold text-primary transition-colors ${
                  selected ? "border-brand bg-cream" : "border-border bg-white hover:border-brand"
                }`}
              >
                {option.plain ? null : (
                  <DishPicture photo={option.photo} fit={option.kind ? "contain" : "cover"} sizes="5rem" variant={option.art} className="h-11 w-11 shrink-0 rounded" />
                )}
                <span className="min-w-0 flex-1 leading-5">
                  {option.label}
                  {delta ? <span className="ml-1.5 whitespace-nowrap text-brand-dark">{delta}</span> : null}
                </span>
                {selected ? (
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-white">
                    <Icon name="check" className="h-3 w-3" />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : group.layout === "cards" ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {group.options.map((option) => (
            <OptionCard
              key={option.id}
              option={option}
              group={group}
              selected={selection.includes(option.id)}
              short={group.options.every((item) => item.plain)}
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
  const [note, setNote] = useState("");
  const { product, groups, recipe, arrangement } = customization;

  const dish = useMemo(() => {
    const sizes = groups.find((group) => group.id === VARIANT_GROUP_ID);
    const chosenSize = draft.selections[VARIANT_GROUP_ID]?.[0];
    return composeDish({
      art: product.art,
      name: product.name,
      description: product.description,
      needsVariant: sizes !== undefined,
      variantName: sizes?.options.find((option) => option.id === chosenSize)?.label,
      groups: groups.filter((group) => group !== sizes),
      selections: draft.selections,
      recipe,
      arrangement,
    });
  }, [product.art, product.name, product.description, groups, recipe, arrangement, draft.selections]);
  const { photo } = product;
  const aiMade =
    photo?.aiMade ||
    dish.parts.some((part) => part.photo?.aiMade) ||
    groups.some((group) => group.options.some((option) => option.photo?.aiMade));
  const dishId = dishIdOf(product.art);
  const builtInPhoto = dishId !== undefined && hasDishPhoto(dishId);
  const explodable = canOpen(dish, photo !== undefined);
  // It opens only on request, then stays open and follows the choices.
  const open = exploded && explodable;

  /** Says what a choice does to the dish. */
  function choose(groupId: string, optionId: string, max: number) {
    const group = groups.find((item) => item.id === groupId);
    const option = group?.options.find((item) => item.id === optionId);
    const chosen = (draft.selections[groupId] ?? []).filter((id) => group?.options.some((item) => item.id === id));
    if (option) {
      if (!chosen.includes(optionId)) {
        setNote(max > 1 && chosen.length >= max ? `Up to ${max}. Remove one first.` : `Added ${option.label}`);
      } else if (max > 1) {
        setNote(`Removed ${option.label}`);
      }
    }
    onSelectOption(groupId, optionId, max);
  }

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
      <div
        className="min-h-0 flex-1 overflow-y-auto pb-8 [--picture-min:clamp(150px,26dvh,220px)] [scroll-padding-top:calc(var(--picture-min)+1rem)]"
        onScroll={(event) => {
          const scrolled = Math.max(0, event.currentTarget.scrollTop);
          event.currentTarget.style.setProperty("--scrolled", `${scrolled}px`);
        }}
      >
        {/* The picture gets smaller while scrolling and then stays in view, so
            every choice below can be seen in it. Its box keeps its height. */}
        <div className="pointer-events-none sticky top-0 z-10 h-[350px]">
        <div
          className="pointer-events-auto relative border-b border-border bg-cream"
          style={{ height: "max(var(--picture-min), calc(350px - var(--scrolled, 0px)))" } as CSSProperties}
        >
          <LiveDish
            parts={dish.parts}
            exploded={open}
            note={note}
            className="h-full w-full"
            cover={
              photo ? (
                <div
                  aria-hidden={open}
                  className={`absolute inset-0 transition-opacity duration-300 motion-reduce:transition-none ${open ? "opacity-0" : "bg-cream"}`}
                >
                  <PhotoImage
                    files={photo.files}
                    alt={photo.alt === product.name ? "" : photo.alt}
                    sizes="(min-width: 768px) 48rem, 100vw"
                    eager
                    className="h-full w-full"
                    fallback={<FoodIllustration variant={product.art} className="h-full w-full" />}
                  />
                </div>
              ) : !open && !note && builtInPhoto ? (
                // Until the first choice; from then on the picture follows the order.
                <FoodIllustration variant={product.art} eager className="absolute inset-0 h-full w-full bg-cream p-4" />
              ) : null
            }
          />
        </div>
        </div>

        <div className="px-5 pt-4 md:px-8">
          {explodable ? (
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setExploded(!open)}
              className="mx-auto mb-4 block min-h-11 rounded-full border border-border bg-white px-5 text-sm font-bold text-primary transition-colors hover:border-brand hover:text-brand-dark"
            >
              {!open ? "See what’s inside" : photo ? "See the photo" : "Put it together"}
            </button>
          ) : null}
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
            onSelectOption={choose}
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
                <FoodIllustration variant={addOn.art} className="h-20 w-full" />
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
            Prices and availability can differ between restaurants. {aiMade
              ? "Some pictures here are illustrations made with AI. Your order will look different."
              : "Your order may look different from the pictures."}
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
