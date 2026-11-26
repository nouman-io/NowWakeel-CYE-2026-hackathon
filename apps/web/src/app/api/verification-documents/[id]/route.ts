import { verificationRequest } from "@/lib/verification/api";
import { requireUuid } from "@/lib/route-params";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = requireUuid((await params).id);
  const result = await verificationRequest(`/verification/documents/${id}`);
  if (!result?.ok) return new Response("Document unavailable.", {
    status: result?.status ?? 503, headers: { "Cache-Control": "private, no-store" },
  });
  return new Response(result.body, { headers: {
    "Content-Type": result.headers.get("Content-Type") ?? "application/octet-stream",
    "Content-Disposition": result.headers.get("Content-Disposition") ?? "attachment",
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
  } });
}
