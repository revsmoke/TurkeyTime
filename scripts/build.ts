import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dir, "..");
const ENTRY = resolve(ROOT, "src/client/main.ts");
const OUT_DIR = resolve(ROOT, "dist");

export interface BuildOptions {
  minify?: boolean;
  sourcemap?: "inline" | "external" | "linked" | "none";
}

export async function buildClient(options: BuildOptions = {}): Promise<boolean> {
  const start = performance.now();
  await mkdir(OUT_DIR, { recursive: true });

  const result = await Bun.build({
    entrypoints: [ENTRY],
    outdir: OUT_DIR,
    naming: "client.js",
    target: "browser",
    format: "esm",
    minify: options.minify ?? true,
    sourcemap: options.sourcemap ?? "none",
  });

  if (!result.success) {
    console.error("[build] Client build failed:");
    for (const log of result.logs) {
      console.error(" ", log.message);
    }
    return false;
  }

  const ms = (performance.now() - start).toFixed(1);
  console.log(`[build] dist/client.js built in ${ms}ms`);
  return true;
}

if (import.meta.main) {
  const ok = await buildClient({ minify: true, sourcemap: "none" });
  if (!ok) {
    process.exit(1);
  }
}
