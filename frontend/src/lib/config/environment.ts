export type DataSource = "mock" | "api";

export type FrontendEnvironment = {
  apiBaseUrl: string | null;
  dataSource: DataSource;
};

function parseDataSource(value: string | undefined): DataSource {
  const normalized = value?.trim().toLowerCase();

  if (!normalized || normalized === "mock") {
    return "mock";
  }

  if (normalized === "api") {
    return "api";
  }

  throw new Error(
    `Invalid NEXT_PUBLIC_DATA_SOURCE value "${value}". Expected "mock" or "api".`,
  );
}

function normalizeBaseUrl(value: string | undefined): string | null {
  const trimmed = value?.trim();

  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed.replace(/\/+$/, "") || "/";
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(
      `Invalid NEXT_PUBLIC_API_BASE_URL value "${value}". Expected an absolute http(s) URL or a path beginning with "/".`,
    );
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(
      `Invalid NEXT_PUBLIC_API_BASE_URL protocol "${parsed.protocol}". Expected http: or https:.`,
    );
  }

  return parsed.toString().replace(/\/+$/, "");
}

function readEnvironment(): FrontendEnvironment {
  // NEXT_PUBLIC_* values must be referenced literally so Next.js can inline them
  // into browser bundles. Do not replace these with dynamic lookups.
  const apiBaseUrl = normalizeBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL);
  const dataSource = parseDataSource(process.env.NEXT_PUBLIC_DATA_SOURCE);

  if (dataSource === "api" && !apiBaseUrl) {
    throw new Error(
      'NEXT_PUBLIC_API_BASE_URL must be configured when NEXT_PUBLIC_DATA_SOURCE is "api".',
    );
  }

  return { apiBaseUrl, dataSource };
}

export const environment: FrontendEnvironment = readEnvironment();

export function getApiBaseUrl(): string {
  if (!environment.apiBaseUrl) {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL is not configured. The API adapter cannot build a request URL.",
    );
  }

  return environment.apiBaseUrl;
}
