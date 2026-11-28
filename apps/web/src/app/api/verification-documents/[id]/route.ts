import { verificationRequest } from "@/lib/verification/api";
import { requireUuid } from "@/lib/route-params";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = requireUuid((await params).id);
  const result = await verificationRequest(`/verification/documents/${id}`);
  if (!result?.ok) return new Response("Document unavailable.", {
    status: result?.status ?? 503, headers: { "Cache-Control": "private, no-store" },
  });
  const mime = result.headers.get("Content-Type")?.split(";")[0].trim();
  const inline = new URL(request.url).searchParams.get("view") === "inline" &&
    (mime === "application/pdf" || mime === "image/jpeg" || mime === "image/png");
  return new Response(result.body, { headers: {
    "Content-Type": result.headers.get("Content-Type") ?? "application/octet-stream",
    "Content-Disposition": inline ? "inline" : result.headers.get("Content-Disposition") ?? "attachment",
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin", "X-Frame-Options": "DENY",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  } });
}
