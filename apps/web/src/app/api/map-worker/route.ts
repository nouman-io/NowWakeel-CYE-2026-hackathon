import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export const runtime = "nodejs";

const workerBundle = "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs";
let workerSource: Promise<Uint8Array<ArrayBuffer> | null> | undefined;

async function readWorker() {
  // Installations can place dependencies in the web app or the workspace root.
  for (const base of [process.cwd(), resolve(process.cwd(), "../..")]) {
    try {
      const source = await readFile(resolve(base, workerBundle));
      return new Uint8Array(source);
    } catch {
      // Try the other package installation path.
    }
  }
  return null;
}

export async function GET() {
  workerSource ??= readWorker();
  const source = await workerSource;
  if (!source) {
    workerSource = undefined;
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  return new Response(source, { headers: {
    "Content-Type": "text/javascript; charset=utf-8",
    "Cache-Control": "public, max-age=3600",
    "X-Content-Type-Options": "nosniff",
  } });
}
