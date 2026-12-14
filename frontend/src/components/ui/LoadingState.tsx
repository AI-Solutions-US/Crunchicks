type LoadingStateProps = {
  label?: string;
  description?: string;
  size?: "page" | "inline";
  className?: string;
};

const sizeClasses = {
  page: "min-h-[50vh] py-16",
  inline: "min-h-40 py-8",
} as const;

export function LoadingState({
  label = "Loading",
  description,
  size = "page",
  className = "",
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex w-full flex-col items-center justify-center gap-4 px-6 text-center ${sizeClasses[size]} ${className}`}
    >
      <span
        aria-hidden="true"
        className="h-10 w-10 animate-spin rounded-full border-4 border-border border-t-brand"
      />
      <div className="space-y-1">
        <p className="text-base font-bold text-primary">{label}</p>
        {description ? (
          <p className="text-sm text-secondary">{description}</p>
        ) : null}
      </div>
    </div>
  );
}
