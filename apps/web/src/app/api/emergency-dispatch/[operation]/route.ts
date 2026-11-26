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
  } else {
    return new Response(null, { status: 404 });
  }

  let body: string | undefined;
  if (request.method === "POST") {
    const raw = await request.text().catch(() => "");
    if (raw.length > 2048) return new Response(null, { status: 413 });
    body = raw || undefined;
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
