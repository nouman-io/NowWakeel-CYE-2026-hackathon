import { requireUuid } from "@/lib/route-params";
import { verificationRequest } from "@/lib/verification/api";

export async function GET(request: Request, { params }: { params: Promise<{ id: string; side: string }> }) {
  const { id, side } = await params;
  const client = requireUuid(id);
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  };
  if (side !== "front" && side !== "back") return new Response(null, { status: 404, headers });
  const file = await verificationRequest(`/admin/client-verifications/${client}/documents/${side}`);
  if (!file?.ok) return new Response(null, { status: file?.status ?? 503, headers });
  const mime = file.headers.get("Content-Type")?.split(";")[0].trim();
  const suffix = mime === "application/pdf" ? "pdf" : mime === "image/jpeg" ? "jpg" : mime === "image/png" ? "png" : null;
  const inline = new URL(request.url).searchParams.get("view") === "inline" && suffix;
  return new Response(file.body, { headers: {
    ...headers, "Content-Type": suffix && mime ? mime : "application/octet-stream",
    "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="cnic-${side}.${suffix ?? "bin"}"`,
  } });
}
