import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { authConfig, SESSION_MAX_AGE_SECONDS, sessionOptions } from "./config";
import { homeFor, identityRequest, type Identity } from "./identity";

export async function authClient(writable = false, requestTimeoutMs?: number) {
  const config = authConfig();
  if (!config) return null;
  const jar = await cookies();
  const baseOptions = sessionOptions();
  return createServerClient(config.url, config.key, {
    ...(requestTimeoutMs && {
      global: {
        fetch: (input, init) => {
          const timeout = AbortSignal.timeout(requestTimeoutMs);
          return fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout });
        },
      },
    }),
    cookieOptions: baseOptions,
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        if (writable) {
          for (const { name, value, options } of values) {
            jar.set(name, value, {
              ...baseOptions,
              ...options,
              maxAge: options?.maxAge === 0 ? 0 : SESSION_MAX_AGE_SECONDS,
            });
          }
        }
      },
    },
  });
}

export const accessToken = cache(async (): Promise<string | null> => {
  const auth = await authClient();
  const result = await auth?.auth.getSession();
  return result?.data.session?.access_token ?? null;
});

export const getSignedInPortal = cache(async (): Promise<{ href: string; label: string } | null> => {
  const token = await accessToken();
  if (!token) return null;
  const identity = await identityRequest<Identity>("/me", token);
  if (!identity.data) return null;
  const href = homeFor(identity.data);
  if (href.startsWith("/lawyer")) return { href, label: "Lawyer Portal" };
  if (href.startsWith("/admin")) return { href, label: "Admin Portal" };
  if (href === "/auth/complete-profile") return { href, label: "Complete Profile" };
  return { href, label: "Client Portal" };
});
