import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export const runtime = "nodejs";

const workerBundle = "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs";

export async function GET() {
  // Installations can place dependencies in the web app or the workspace root.
  for (const base of [process.cwd(), resolve(process.cwd(), "../..")]) {
    try {
      const source = await readFile(resolve(base, workerBundle));
      return new Response(new Uint8Array(source), { headers: {
        "Content-Type": "text/javascript; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      } });
    } catch {
      // Try the other package installation path.
    }
  }
  return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
}
