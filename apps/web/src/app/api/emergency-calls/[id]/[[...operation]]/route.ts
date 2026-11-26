import { authClient } from "@/lib/auth/server";
import { siteOrigin } from "@/lib/auth/config";
import { parseApiOrigin } from "@/lib/config";

const allowed = new Set(["GET:", "POST:session", "POST:accept", "POST:reject", "POST:end",
  "PUT:link", "GET:signals", "PUT:signals", "GET:relay"]);
const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

async function forward(request: Request, { params }: { params: Promise<{ id: string; operation?: string[] }> }) {
  const auth = await authClient(true);
  const token = (await auth?.auth.getSession())?.data.session?.access_token;
  if (!token) return new Response(null, { status: 401 });
  const { id, operation = [] } = await params;
  const action = operation.join("/");
  if (!uuid.test(id) || !allowed.has(`${request.method}:${action}`)) return new Response(null,{status:404});
  if (request.method !== "GET" && request.headers.get("Origin") !== siteOrigin()) return new Response(null,{status:403});
  let body: string | undefined;
  if (request.method !== "GET") {
    const reader = request.body?.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    if (reader) for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.length;
      if (size > 36_000) { await reader.cancel(); return new Response(null, {status:413}); }
      chunks.push(part.value);
    }
    body=Buffer.concat(chunks).toString("utf8");
  }
  const origin=parseApiOrigin(process.env.WAKEELNOW_INTERNAL_API_ORIGIN || process.env.NEXT_PUBLIC_API_ORIGIN);
  try {
    const suffix=action ? `/${action}` : "";
    const response=await fetch(`${origin}/api/v1/emergency/requests/${id}/communication${suffix}${new URL(request.url).search}`,{
      method:request.method,body,cache:"no-store",signal:AbortSignal.timeout(8000),
      headers:{Authorization:`Bearer ${token}`, "Content-Type":"application/json"},
    });
    return new Response(response.body,{status:response.status,headers:{
      "Content-Type":response.headers.get("Content-Type") ?? "application/json","Cache-Control":"private, no-store",
    }});
  } catch { return Response.json({code:"CALL_NETWORK_UNAVAILABLE"},{status:503}); }
}

export { forward as GET, forward as POST, forward as PUT };
