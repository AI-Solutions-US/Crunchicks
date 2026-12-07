type BrandMarkProps = {
  compact?: boolean;
  className?: string;
};

/**
 * Original text-based wordmark used as a stand-in for the licensed brand
 * artwork. Replace with approved artwork when it becomes available.
 */
export function BrandMark({ compact = false, className = "" }: BrandMarkProps) {
  return (
    <span
      className={`inline-flex select-none flex-col items-center leading-none ${className}`}
      aria-label="Crunchicks"
    >
      <span className="font-display text-[26px] font-black uppercase tracking-[-0.055em] text-brand sm:text-[30px] md:text-[34px]">
        Crunchicks
      </span>
      {!compact && (
        <span className="mt-1 hidden text-[7px] font-bold uppercase tracking-[0.34em] text-brand-dark sm:block md:text-[8px]">
          
        </span>
      )}
    </span>
  );
}


