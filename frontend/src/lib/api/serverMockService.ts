import { connection } from "next/server";
import { getDataSource, mockService } from "./dataSource";

/**
 * Server-component variant of `mockService` for operations that have no API
 * contract yet. In API mode it first opts the render into request time, so
 * `next build` can prerender the route shell and `DataSourceNotConfiguredError`
 * is raised when the route is requested (and handled by the error boundary)
 * rather than failing the build. Mock mode is unchanged and stays static.
 *
 * Only import this from server components or server-only services.
 */
export async function serverMockService<T>(
  operation: string,
  load: () => T | Promise<T>,
): Promise<T> {
  if (getDataSource() !== "mock") {
    await connection();
  }

  return mockService(operation, load);
}
