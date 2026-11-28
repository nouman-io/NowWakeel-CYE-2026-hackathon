import { accessToken } from "@/lib/auth/server";
import { siteOrigin } from "@/lib/auth/config";
import { parseApiOrigin } from "@/lib/config";

async function forward(request: Request, { params }: { params: Promise<{ operation: string }> }) {
  const token = await accessToken();
  if (!token) return new Response(null, { status: 401 });
  if (request.method !== "GET" && request.headers.get("Origin") !== siteOrigin()) {
    return new Response(null, { status: 403 });
  }
  const { operation } = await params;
  const query = new URL(request.url).searchParams;
  const id = query.get("requestId") ?? "";
  const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
  let path: string;
  if (operation === "position" && uuid.test(id)) {
    const sharing = query.get("sharingId") ?? "";
    if (request.method === "DELETE" && !uuid.test(sharing)) return new Response(null, { status: 422 });
    path = `/emergency/requests/${id}/position${request.method === "DELETE" ? `?sharingId=${sharing}` : ""}`;
  }
  else if (operation === "position-consent" && request.method === "POST" && uuid.test(id)) {
    path = `/emergency/requests/${id}/position-consent`;
  } else if (request.method === "GET" && ["search", "reverse", "route", "route-preview"].includes(operation)) {
    const keys =
      operation === "search"
        ? ["q"]
        : operation === "reverse"
          ? ["latitude", "longitude"]
          : operation === "route-preview"
            ? ["originLat", "originLon", "destLat", "destLon"]
            : ["requestId"];
    const fields = new URLSearchParams(keys.map((key) => [key, query.get(key) ?? ""]));
    path = `/locations/${operation}?${fields}`;
  } else return new Response(null, { status: 404 });

  let body: string | undefined;
  if (request.method === "PUT" || request.method === "POST") {
    const reader = request.body?.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    if (reader) for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.length;
      if (size > 512) {
        await reader.cancel();
        return new Response(null, { status: 413 });
      }
      chunks.push(chunk.value);
    }
    body = Buffer.concat(chunks).toString("utf8");
  }
  try {
    const origin = parseApiOrigin(process.env.WAKEELNOW_INTERNAL_API_ORIGIN || process.env.NEXT_PUBLIC_API_ORIGIN);
    const response = await fetch(`${origin}/api/v1${path}`, {
      method: request.method, body, cache: "no-store", signal: AbortSignal.timeout(8500),
      headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    });
    return new Response(response.body, { status: response.status, headers: {
      "Cache-Control": "private, no-store", "Content-Type": response.headers.get("Content-Type") ?? "application/json",
    } });
  } catch {
    return Response.json({ code: "LOCATION_PROVIDER_UNAVAILABLE" }, {
      status: 503, headers: { "Cache-Control": "private, no-store" },
    });
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as DELETE };
