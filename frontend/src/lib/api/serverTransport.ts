import { getCloudflareContext } from "@opennextjs/cloudflare";

type ApiBinding = { fetch: typeof fetch };

/** Only the path matters: a service binding ignores the host name. */
const BINDING_ORIGIN = "https://crunchicks-api";
const LOCAL_API_ORIGIN = "http://127.0.0.1:8000";

function getApiBinding(): ApiBinding | null {
  try {
    return (getCloudflareContext().env as { API?: ApiBinding }).API ?? null;
  } catch {
    // Not running on Cloudflare (`next dev`, `next start`, `next build`).
    return null;
  }
}

/**
 * Server-side request to the backend. On Cloudflare it goes through the `API`
 * service binding, because the API Worker has no public address. Elsewhere it
 * uses `API_ORIGIN`, which defaults to the local FastAPI server.
 *
 * Server only: never import this statically from client code.
 */
export async function fetchFromApi(
  pathWithQuery: string,
  init: RequestInit = {},
): Promise<Response> {
  const binding = getApiBinding();
  if (binding) {
    const bindingInit = { ...init };
    delete bindingInit.cache;
    delete bindingInit.credentials;
    return binding.fetch(`${BINDING_ORIGIN}${pathWithQuery}`, bindingInit);
  }

  const origin = (process.env.API_ORIGIN?.trim() || LOCAL_API_ORIGIN).replace(
    /\/+$/,
    "",
  );
  return fetch(`${origin}${pathWithQuery}`, { ...init, cache: "no-store" });
}
