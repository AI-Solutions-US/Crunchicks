import type { NextRequest } from "next/server";
import { fetchFromApi } from "@/src/lib/api/serverTransport";

/**
 * Same-origin proxy to the backend. The browser only talks to this site, so
 * there is no CORS setup and session cookies stay first-party.
 */

// Larger than the biggest accepted API body (a CMS CSV import).
const MAX_BODY_BYTES = 6 * 1024 * 1024;

const FORWARDED_REQUEST_HEADERS = [
  "accept",
  "authorization",
  "content-type",
  "cookie",
  "origin",
  "sec-fetch-site",
  "user-agent",
  "x-request-id",
];

function errorResponse(status: number, code: string, message: string) {
  return Response.json(
    { error: { code, message, details: [] } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

async function proxy(request: NextRequest): Promise<Response> {
  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  // Set by Cloudflare and never copied from a client-supplied X-Client-IP.
  const clientIp = request.headers.get("cf-connecting-ip");
  if (clientIp) headers.set("x-client-ip", clientIp);

  let body: ArrayBuffer | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
      return errorResponse(413, "payload_too_large", "The request is too large.");
    }
    body = await request.arrayBuffer();
    if (body.byteLength > MAX_BODY_BYTES) {
      return errorResponse(413, "payload_too_large", "The request is too large.");
    }
  }

  const { pathname, search } = request.nextUrl;
  try {
    const response = await fetchFromApi(`${pathname}${search}`, {
      method: request.method,
      headers,
      body: body?.byteLength ? body : undefined,
      redirect: "manual",
    });
    const responseHeaders = new Headers(response.headers);
    // `fetch` has already decoded the body.
    responseHeaders.delete("content-encoding");
    responseHeaders.delete("content-length");
    responseHeaders.delete("transfer-encoding");
    return new Response(response.body, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("API proxy request failed", error);
    return errorResponse(502, "bad_gateway", "Unable to reach the API.");
  }
}

export {
  proxy as DELETE,
  proxy as GET,
  proxy as PATCH,
  proxy as POST,
  proxy as PUT,
};
