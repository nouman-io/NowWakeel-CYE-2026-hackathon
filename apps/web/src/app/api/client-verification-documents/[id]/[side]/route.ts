import { requireUuid } from "@/lib/route-params";
import { verificationRequest } from "@/lib/verification/api";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; side: string }> }) {
  const { id, side } = await params;
  const client = requireUuid(id);
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  if (side !== "front" && side !== "back") return new Response(null, { status: 404, headers });
  const file = await verificationRequest(`/admin/client-verifications/${client}/documents/${side}`);
  if (!file?.ok) return new Response(null, { status: file?.status ?? 503, headers });
  return new Response(file.body, { headers: {
    ...headers, "Content-Type": file.headers.get("Content-Type") ?? "application/octet-stream",
    "Content-Disposition": file.headers.get("Content-Disposition") ?? "attachment",
  } });
}
