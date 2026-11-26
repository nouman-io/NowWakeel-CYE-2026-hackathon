import { defineConfig, devices } from "@playwright/test";
import { resolve } from "node:path";

const web = resolve(__dirname);
const root = resolve(web, "../..");
const webOrigin = "http://127.0.0.1:3101";
const apiOrigin = "http://127.0.0.1:8101";
const useLiveCatalog = process.env.WAKEELNOW_TEST_CATALOG_LIVE === "1";
const python = process.env.WAKEELNOW_TEST_PYTHON ??
  resolve(root, process.platform === "win32" ? ".venv/Scripts/python.exe" : ".venv/bin/python");

export default defineConfig({
  testDir: resolve(root, "tests/e2e"),
  use: { baseURL: webOrigin },
  projects: [{ name: "chromium", use: {
    ...devices["Desktop Chrome"],
    channel: process.env.WAKEELNOW_BROWSER_CHANNEL || undefined,
  }}],
  webServer: [
    {
      command: `"${python}" -m uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8101 --no-access-log`,
      cwd: resolve(root, "services/api"),
      env: { ...(useLiveCatalog ? {} : { DATABASE_URL: "" }), SUPABASE_URL: "", SUPABASE_PUBLISHABLE_KEY: "",
        CORS_ORIGINS: JSON.stringify([webOrigin]) },
      url: `${apiOrigin}/api/v1/health`,
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3101",
      cwd: web,
      env: { NEXT_PUBLIC_API_ORIGIN: apiOrigin, NEXT_TELEMETRY_DISABLED: "1",
        WAKEELNOW_SITE_ORIGIN: webOrigin, WAKEELNOW_INTERNAL_API_ORIGIN: apiOrigin,
        SUPABASE_URL: "", SUPABASE_PUBLISHABLE_KEY: "" },
      url: webOrigin,
      timeout: 120_000,
    },
  ],
});
