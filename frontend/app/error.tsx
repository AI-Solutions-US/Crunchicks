"use client";

import { useEffect } from "react";
import { Button } from "@/src/components/ui/Button";
import { ErrorState } from "@/src/components/ui/ErrorState";
import { isApiError } from "@/src/lib/api/errors";

function isErrorWithDigest(error: unknown): error is { digest: string } {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string"
  );
}

export default function AppError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const requestId = isApiError(error) ? error.requestId : null;
  const reference = requestId ?? (isErrorWithDigest(error) ? error.digest : undefined);
  const developmentMessage =
    process.env.NODE_ENV === "development" && error instanceof Error
      ? error.message
      : undefined;

  return (
    <ErrorState
      title="We couldn't load this page"
      description={
        developmentMessage ??
        "Please try again. If the problem continues, contact support."
      }
      reference={reference ?? undefined}
      action={
        <Button variant="primary" onClick={retry}>
          Try again
        </Button>
      }
    />
  );
}
