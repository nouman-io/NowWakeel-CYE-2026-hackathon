import { siteOrigin } from "@/lib/auth/config";
import { accessToken } from "@/lib/auth/server";
import { parseApiOrigin } from "@/lib/config";

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const maxUpload = 5 * 1024 * 1024;
const supported = new Set(["image/jpeg", "image/png", "image/webp"]);

async function forward(request: Request) {
  const writing = request.method !== "GET";
  if (writing && request.headers.get("origin") !== siteOrigin()) return new Response(null, { status: 403, headers });
  const token = await accessToken();
  if (!token) return new Response(null, { status: 401, headers });

  const uploading = request.method === "PUT";
  const type = request.headers.get("content-type") ?? "";
  if (uploading && !supported.has(type)) return new Response(null, { status: 415, headers });
  const length = request.headers.get("content-length");
  if (uploading && length && Number(length) > maxUpload) return new Response(null, { status: 413, headers });

  const origin = parseApiOrigin(process.env.WAKEELNOW_INTERNAL_API_ORIGIN || process.env.NEXT_PUBLIC_API_ORIGIN);
  try {
    const options: RequestInit & { duplex?: "half" } = {
      method: request.method, cache: "no-store", signal: AbortSignal.timeout(15000),
      headers: { Authorization: `Bearer ${token}`, ...(uploading ? { "Content-Type": type } : {}) },
      ...(uploading ? { body: request.body, duplex: "half" } : {}),
    };
    const response = await fetch(`${origin}/api/v1/me/profile-picture`, options);
    if (request.method === "GET" && response.status === 200) {
      if (response.headers.get("content-type") !== "image/jpeg") return new Response(null, { status: 502, headers });
      return new Response(response.body, { headers: { ...headers, "Content-Type": "image/jpeg" } });
    }
    await response.body?.cancel();
    return new Response(null, { status: response.status, headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}

export { forward as GET, forward as PUT, forward as DELETE };
