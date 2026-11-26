import { parseApiOrigin } from "@/lib/config";

export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 10; // 10 days

export function authConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key?.startsWith("sb_publishable_")) return null;
  const project = URL.parse(url);
  if (!project) return null;
  if (project.protocol !== "https:" || project.origin !== url.replace(/\/$/, "")) return null;
  return { url: project.origin, key };
}

export function siteOrigin() {
  const configured = process.env.WAKEELNOW_SITE_ORIGIN?.trim();
  if (configured) return parseApiOrigin(configured);
  const herokuApp = process.env.HEROKU_APP_NAME?.trim();
  if (herokuApp) return parseApiOrigin(`https://${herokuApp}.herokuapp.com`);
  return parseApiOrigin("http://localhost:3000");
}

export function sessionOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: siteOrigin().startsWith("https://"),
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}
