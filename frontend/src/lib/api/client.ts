import { getApiBaseUrl } from "../config/environment";
import {
  ApiError,
  isApiErrorEnvelope,
  parseApiErrorDetails,
} from "./errors";

const DEFAULT_TIMEOUT_MS = 10_000;
/** A read that hangs is given up early, because it gets a second try. */
const FIRST_READ_TIMEOUT_MS = 5_000;
const RETRY_DELAY_MS = 300;

export type ApiQueryValue = string | number | boolean | null | undefined;

export type ApiRequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, ApiQueryValue>;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
  cache?: RequestCache;
  credentials?: RequestCredentials;
};

function isAbsoluteUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

function appendQuery(
  url: string,
  query?: Record<string, ApiQueryValue>,
): string {
  if (!query) {
    return url;
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) {
      params.set(key, String(value));
    }
  }

  const queryString = params.toString();
  if (!queryString) {
    return url;
  }

  return `${url}${url.includes("?") ? "&" : "?"}${queryString}`;
}

function buildRequestUrl(
  path: string,
  query?: Record<string, ApiQueryValue>,
): string {
  const baseUrl = getApiBaseUrl().replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = appendQuery(`${baseUrl}${normalizedPath}`, query);

  if (isAbsoluteUrl(url)) {
    return url;
  }

  // A relative base URL means "same origin" in the browser. On the server there
  // is no origin, so `sendRequest` hands the path to the server transport.
  return typeof window === "undefined"
    ? url
    : new URL(url, window.location.origin).toString();
}

async function sendRequest(url: string, init: RequestInit): Promise<Response> {
  if (typeof window === "undefined" && !isAbsoluteUrl(url)) {
    const { fetchFromApi } = await import("./serverTransport");
    return fetchFromApi(url, init);
  }

  return fetch(url, init);
}

function statusToErrorCode(status: number): string {
  switch (status) {
    case 400:
      return "bad_request";
    case 401:
      return "unauthorized";
    case 403:
      return "forbidden";
    case 404:
      return "not_found";
    case 405:
      return "method_not_allowed";
    case 409:
      return "conflict";
    case 422:
      return "validation_error";
    case 429:
      return "too_many_requests";
    case 503:
      return "service_unavailable";
    default:
      return status >= 500 ? "internal_error" : "api_error";
  }
}

async function createResponseError(response: Response): Promise<ApiError> {
  const requestId = response.headers.get("X-Request-ID");
  let payload: unknown = null;
  const text = await response.text();

  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (isApiErrorEnvelope(payload)) {
    return new ApiError(payload.error.message, {
      code: payload.error.code,
      status: response.status,
      requestId: payload.error.requestId ?? requestId,
      details: parseApiErrorDetails(payload.error.details),
    });
  }

  return new ApiError(
    `The API returned HTTP ${response.status}${
      response.statusText ? ` ${response.statusText}` : ""
    }.`,
    {
      code: statusToErrorCode(response.status),
      status: response.status,
      requestId,
    },
  );
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

/** Failures that often pass by themselves: no answer, or a server-side error. */
function isTemporary(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === "network_error" ||
      error.code === "request_timeout" ||
      (error.status ?? 0) >= 500)
  );
}

/**
 * Shared typed API adapter. Feature services call this function; presenters and
 * UI components must not construct endpoint requests directly.
 *
 * A read (GET) that fails for a temporary reason is tried once more. Anything
 * that changes data is sent once only: it may have worked even though the
 * answer was lost, and an order must never be placed twice.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  if ((options.method ?? "GET") !== "GET") {
    return requestOnce<T>(path, options);
  }

  try {
    return await requestOnce<T>(path, {
      ...options,
      timeoutMs: options.timeoutMs ?? FIRST_READ_TIMEOUT_MS,
    });
  } catch (error) {
    if (!isTemporary(error) || options.signal?.aborted) throw error;
  }

  await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  return requestOnce<T>(path, options);
}

async function requestOnce<T>(
  path: string,
  options: ApiRequestOptions,
): Promise<T> {
  const url = buildRequestUrl(path, options.query);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  let timedOut = false;

  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const externalSignal = options.signal;
  const abortFromExternalSignal = () => controller.abort();
  externalSignal?.addEventListener("abort", abortFromExternalSignal, {
    once: true,
  });
  if (externalSignal?.aborted) controller.abort();

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...options.headers,
  };

  const hasBody = options.body !== undefined;
  const hasContentType = Object.keys(headers).some(
    (key) => key.toLowerCase() === "content-type",
  );
  if (hasBody && !hasContentType) {
    headers["Content-Type"] = "application/json";
  }

  try {
    const response = await sendRequest(url, {
      method: options.method ?? "GET",
      headers,
      body: hasBody ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
      cache: options.cache ?? "no-store",
      credentials: options.credentials ?? "same-origin",
    });

    if (!response.ok) {
      throw await createResponseError(response);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const text = await response.text();
    if (!text) {
      return undefined as T;
    }

    try {
      return JSON.parse(text) as T;
    } catch {
      throw new ApiError("The API returned an invalid JSON response.", {
        code: "invalid_response",
        status: response.status,
        requestId: response.headers.get("X-Request-ID"),
      });
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (timedOut) {
      throw new ApiError("The API request timed out.", {
        code: "request_timeout",
      });
    }

    if (externalSignal?.aborted || isAbortError(error)) {
      throw new ApiError("The API request was cancelled.", {
        code: "request_aborted",
      });
    }

    throw new ApiError("Unable to reach the API.", {
      code: "network_error",
    });
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener("abort", abortFromExternalSignal);
  }
}
