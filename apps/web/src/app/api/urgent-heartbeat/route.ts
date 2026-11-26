import { siteOrigin } from "@/lib/auth/config";
import { catalogRequest } from "@/lib/catalog/api";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== siteOrigin()) return new Response(null, { status: 403 });
  let body: object | undefined;
  const raw = await request.text().catch(() => "");
  if (raw.length > 512) return new Response(null, { status: 413 });
  if (raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) body = parsed as object;
    } catch {
      return new Response(null, { status: 400 });
    }
  }
  const response = await catalogRequest("/emergency/presence/heartbeat", {
    authenticated: true, method: "POST", body,
  });
  if (!response) return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  return new Response(response.body, {
    status: response.status,
    headers: { "Cache-Control": "no-store", "Content-Type": response.headers.get("Content-Type") ?? "application/json" },
  });
}
