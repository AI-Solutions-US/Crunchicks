import { environment, type DataSource } from "../config/environment";

/**
 * Raised when a feature service is called in API mode but only the explicitly
 * selected mock implementation exists. This prevents mock success data from
 * masquerading as a production API response.
 */
export class DataSourceNotConfiguredError extends Error {
  readonly operation: string;

  constructor(operation: string) {
    super(
      `The "${operation}" operation is only backed by mock data. ` +
        'Set NEXT_PUBLIC_DATA_SOURCE="mock" for the demo data source, or implement the approved API contract and adapter before enabling API mode.',
    );
    this.name = "DataSourceNotConfiguredError";
    this.operation = operation;
  }
}

export function getDataSource(): DataSource {
  return environment.dataSource;
}

/**
 * Runs a mock-backed service operation only while the mock data source is
 * explicitly selected. Production API implementations should replace this call
 * once their feature contract is approved; they must never silently fall back
 * to mock data when an API request fails.
 */
export async function mockService<T>(
  operation: string,
  load: () => T | Promise<T>,
): Promise<T> {
  if (environment.dataSource !== "mock") {
    throw new DataSourceNotConfiguredError(operation);
  }

  return load();
}
