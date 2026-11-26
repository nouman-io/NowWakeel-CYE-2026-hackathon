import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { authConfig, sessionOptions } from "./config";

export async function authClient(writable = false) {
  const config = authConfig();
  if (!config) return null;
  const jar = await cookies();
  return createServerClient(config.url, config.key, {
    cookieOptions: sessionOptions(),
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        if (writable) {
          for (const { name, value, options } of values) jar.set(name, value, options);
        }
      },
    },
  });
}

export async function accessToken(): Promise<string | null> {
  const auth = await authClient();
  const result = await auth?.auth.getSession();
  return result?.data.session?.access_token ?? null;
}
