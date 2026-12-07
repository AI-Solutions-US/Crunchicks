import { Icon } from "@/src/components/shared/Icon";

type QuantityStepperProps = {
  value: number;
  onChange: (quantity: number) => void;
  min?: number;
  max?: number;
  compact?: boolean;
  label?: string;
};

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  compact = false,
  label = "Product quantity",
}: QuantityStepperProps) {
  const size = compact ? "h-8 w-8" : "h-10 w-10";

  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Decrement ${label}`}
        className={`${size} grid place-items-center rounded-full border border-border bg-white text-primary transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40`}
      >
        <Icon name="minus" className="h-4 w-4" />
      </button>
      <span className="min-w-6 text-center text-sm font-bold text-primary" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Increment ${label}`}
        className={`${size} grid place-items-center rounded-full border border-border bg-white text-primary transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40`}
      >
        <Icon name="plus" className="h-4 w-4" />
      </button>
    </div>
  );
}
