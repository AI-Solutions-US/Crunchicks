export type ApiErrorDetail = {
  code: string;
  field?: string;
  message: string;
};

export type ApiErrorEnvelope = {
  error: {
    code: string;
    message: string;
    requestId?: string;
    details?: ApiErrorDetail[];
  };
};

export type ApiErrorOptions = {
  code: string;
  status?: number | null;
  requestId?: string | null;
  details?: ApiErrorDetail[];
};

/**
 * Represents a handled API failure. The backend error envelope is the canonical
 * source for `code`, `message`, `requestId`, and `details`.
 */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number | null;
  readonly requestId: string | null;
  readonly details: ApiErrorDetail[];

  constructor(message: string, options: ApiErrorOptions) {
    super(message);
    this.name = "ApiError";
    this.code = options.code;
    this.status = options.status ?? null;
    this.requestId = options.requestId ?? null;
    this.details = options.details ?? [];
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isApiErrorEnvelope(value: unknown): value is ApiErrorEnvelope {
  if (!isRecord(value) || !isRecord(value.error)) {
    return false;
  }

  return (
    typeof value.error.code === "string" &&
    typeof value.error.message === "string"
  );
}

export function parseApiErrorDetails(value: unknown): ApiErrorDetail[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((entry) => {
    if (
      !isRecord(entry) ||
      typeof entry.code !== "string" ||
      typeof entry.message !== "string"
    ) {
      return [];
    }

    return [
      {
        code: entry.code,
        message: entry.message,
        ...(typeof entry.field === "string" ? { field: entry.field } : {}),
      },
    ];
  });
}
