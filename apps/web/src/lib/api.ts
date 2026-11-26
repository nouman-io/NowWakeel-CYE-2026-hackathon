import { parseApiOrigin } from "./config";
import type { HealthResponse, StatusPath } from "./api-types";

export class ApiError extends Error {
  constructor(readonly status?: number) {
    super("The API status could not be verified.");
  }
}

export async function getApiStatus(
  path: StatusPath = "/health",
  signal?: AbortSignal,
): Promise<HealthResponse> {
  const configured = process.env.NEXT_PUBLIC_API_ORIGIN?.trim();
  const origin = parseApiOrigin(
    configured || (typeof window !== "undefined" ? window.location.origin : undefined),
  );
  const timeout = AbortSignal.timeout(5000);
  try {
    const response = await fetch(`${origin}/api/v1${path}`, {
      cache: "no-store",
      credentials: "omit",
      headers: { Accept: "application/json" },
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok) throw new ApiError(response.status);
    const body: unknown = await response.json();
    if (!body || typeof body !== "object" || !("status" in body) || body.status !== "OK") {
      throw new ApiError();
    }
    return { status: body.status };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError();
  }
}
