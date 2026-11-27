import { accessToken } from "@/lib/auth/server";
import { siteOrigin } from "@/lib/auth/config";
import { parseApiOrigin } from "@/lib/config";

const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

async function forward(request: Request, { params }: { params: Promise<{ operation: string }> }) {
  const token = await accessToken();
  if (!token) return new Response(null, { status: 401 });
  if (request.method !== "GET" && request.headers.get("Origin") !== siteOrigin()) {
    return new Response(null, { status: 403 });
  }
  const { operation } = await params;
  const query = new URL(request.url).searchParams;
  const intakeId = query.get("intakeId") ?? "";
  const offerId = query.get("offerId") ?? "";

  let path: string;
  if (operation === "dispatch" && request.method === "GET" && uuid.test(intakeId)) {
    path = `/emergency/intakes/${intakeId}/dispatch`;
  } else if (operation === "broadcast" && request.method === "POST" && uuid.test(intakeId)) {
    path = `/emergency/intakes/${intakeId}/broadcast`;
  } else if (operation === "cancel" && request.method === "POST" && uuid.test(intakeId)) {
    path = `/emergency/intakes/${intakeId}/broadcast/cancel`;
  } else if (operation === "choose" && request.method === "POST" && uuid.test(intakeId) && uuid.test(offerId)) {
    path = `/emergency/intakes/${intakeId}/offers/${offerId}/choose`;
  } else if (operation === "radar" && request.method === "GET") {
    path = "/emergency/radar";
  } else if (operation === "respond" && request.method === "POST" && uuid.test(intakeId)) {
    path = `/emergency/radar/${intakeId}/respond`;
  } else if (operation === "availability" && request.method === "POST") {
    path = "/emergency/availability";
  } else if (operation === "online-lawyers" && request.method === "GET") {
    const qs = new URLSearchParams();
    for (const key of ["latitude", "longitude", "radiusKm", "category", "mode"]) {
      const val = query.get(key);
      if (val) qs.set(key, val);
    }
    const suffix = qs.toString();
    path = suffix ? `/emergency/online-lawyers?${suffix}` : "/emergency/online-lawyers";
  } else {
    return new Response(null, { status: 404 });
  }

  let body: string | undefined;
  if (request.method === "POST") {
    const type = request.headers.get("content-type")?.split(";", 1)[0].toLowerCase();
    if (type !== "application/json") return new Response(null, { status: 415 });
    const maxBytes = 2048;
    if (Number(request.headers.get("content-length")) > maxBytes) return new Response(null, { status: 413 });
    const reader = request.body?.getReader();
    if (!reader) return new Response(null, { status: 400 });
    const buffer = new Uint8Array(maxBytes);
    let offset = 0;
    try {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        if (offset + chunk.value.byteLength > maxBytes) {
          void reader.cancel().catch(() => {});
          return new Response(null, { status: 413 });
        }
        buffer.set(chunk.value, offset);
        offset += chunk.value.byteLength;
      }
      body = new TextDecoder().decode(buffer.subarray(0, offset));
      if (!body.trim()) return new Response(null, { status: 400 });
    } catch {
      return new Response(null, { status: 400 });
    } finally {
      reader.releaseLock();
    }
  }

  try {
    const origin = parseApiOrigin(process.env.WAKEELNOW_INTERNAL_API_ORIGIN || process.env.NEXT_PUBLIC_API_ORIGIN);
    const response = await fetch(`${origin}/api/v1${path}`, {
      method: request.method,
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(8500),
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
    });
    return new Response(response.body, {
      status: response.status,
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": response.headers.get("Content-Type") ?? "application/json",
      },
    });
  } catch {
    return Response.json({ code: "DISPATCH_UNAVAILABLE" }, {
      status: 503,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
}

export { forward as GET, forward as POST };
