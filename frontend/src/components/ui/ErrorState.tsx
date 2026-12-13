import type { ReactNode } from "react";

type ErrorStateProps = {
  title?: string;
  description?: string;
  reference?: string;
  action?: ReactNode;
  className?: string;
};

export function ErrorState({
  title = "Something went wrong",
  description = "Please try again. If the problem continues, contact support.",
  reference,
  action,
  className = "",
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={`mx-auto flex min-h-[50vh] w-full max-w-xl flex-col items-center justify-center gap-4 px-6 py-16 text-center ${className}`}
    >
      <span
        aria-hidden="true"
        className="flex h-10 w-10 items-center justify-center rounded-full border border-error/30 bg-error/10 text-lg font-bold text-error"
      >
        !
      </span>
      <div className="space-y-2">
        <h1 className="text-xl font-bold text-primary">{title}</h1>
        <p className="text-sm leading-6 text-secondary">{description}</p>
        {reference ? (
          <p className="text-xs text-secondary">Reference: {reference}</p>
        ) : null}
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}
