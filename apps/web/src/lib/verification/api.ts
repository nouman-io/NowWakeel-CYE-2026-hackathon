import { accessToken } from "@/lib/auth/server";
import { parseApiOrigin } from "@/lib/config";

export async function verificationRequest(path: string, options: RequestInit = {}) {
  const token = await accessToken();
  if (!token) return new Response(null, { status: 401 });
  const origin = parseApiOrigin(process.env.WAKEELNOW_INTERNAL_API_ORIGIN || process.env.NEXT_PUBLIC_API_ORIGIN);
  try {
    return await fetch(`${origin}/api/v1${path}`, {
      ...options,
      headers: { ...options.headers, Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(
        options.method === "PUT" ? 185_000 : !options.method || options.method === "GET" ? 12_000 : 75_000,
      ),
    });
  } catch {
    return null;
  }
}

export async function getVerification<T>(path: string): Promise<{ data: T } | { error: true }> {
  const result = await verificationRequest(path);
  if (!result?.ok) return { error: true };
  return { data: await result.json() as T };
}
