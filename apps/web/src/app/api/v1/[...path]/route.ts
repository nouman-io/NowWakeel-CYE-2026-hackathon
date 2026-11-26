import { parseApiOrigin } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FORWARDED_REQUEST_HEADERS = [
  "accept",
  "authorization",
  "content-type",
  "idempotency-key",
  "x-filename",
];

const FORWARDED_RESPONSE_HEADERS = [
  "content-type",
  "content-disposition",
  "cache-control",
  "x-request-id",
  "x-content-type-options",
  "www-authenticate",
];

async function proxyToApi(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const rawOrigin =
    process.env.WAKEELNOW_INTERNAL_API_ORIGIN?.trim() ||
    process.env.NEXT_PUBLIC_API_ORIGIN?.trim();
  if (!rawOrigin) {
    return Response.json({ code: "API_ORIGIN_NOT_CONFIGURED" }, { status: 503 });
  }

  const origin = parseApiOrigin(rawOrigin);
  const requestUrl = new URL(request.url);
  if (origin === requestUrl.origin) {
    return Response.json({ code: "API_ORIGIN_NOT_CONFIGURED" }, { status: 503 });
  }

  const { path } = await params;
  const targetUrl = `${origin}/api/v1/${path.join("/")}${requestUrl.search}`;
  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  try {
    const init: RequestInit & { duplex?: "half" } = {
      method: request.method,
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(190000),
    };
    if (request.body && request.method !== "GET" && request.method !== "HEAD") {
      init.body = request.body;
      init.duplex = "half";
    }
    const upstream = await fetch(targetUrl, init);
    const responseHeaders = new Headers();
    for (const name of FORWARDED_RESPONSE_HEADERS) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return Response.json({ code: "API_UNAVAILABLE" }, { status: 503 });
  }
}

export {
  proxyToApi as GET,
  proxyToApi as POST,
  proxyToApi as PATCH,
  proxyToApi as PUT,
  proxyToApi as DELETE,
  proxyToApi as HEAD,
  proxyToApi as OPTIONS,
};
