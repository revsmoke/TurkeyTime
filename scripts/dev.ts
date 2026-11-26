import { watch } from "node:fs";
import { resolve } from "node:path";
import { buildClient } from "./build";

const ROOT = resolve(import.meta.dir, "..");
const WATCH_DIRS = [
  resolve(ROOT, "src/client"),
  resolve(ROOT, "src/shared"),
];

async function startDev(): Promise<void> {
  const initialOk = await buildClient({ minify: false, sourcemap: "inline" });
  if (!initialOk) {
    console.warn("[dev] Initial client build failed; waiting for fixes...");
  }

  let rebuildTimer: ReturnType<typeof setTimeout> | null = null;
  let building = false;
  let queued = false;

  const triggerBuild = async () => {
    if (building) {
      queued = true;
      return;
    }
    building = true;
    try {
      await buildClient({ minify: false, sourcemap: "inline" });
    } finally {
      building = false;
      if (queued) {
        queued = false;
        void triggerBuild();
      }
    }
  };

  const scheduleRebuild = (filename?: string | null) => {
    if (filename && !filename.endsWith(".ts")) return;
    if (rebuildTimer) clearTimeout(rebuildTimer);
    rebuildTimer = setTimeout(() => {
      console.log(`[dev] Change detected (${filename ?? "client/shared"}), rebuilding...`);
      void triggerBuild();
    }, 60);
  };

  const watchers = WATCH_DIRS.map((dir) =>
    watch(dir, { recursive: true }, (_event, filename) => {
      scheduleRebuild(filename);
    }),
  );

  const serverProc = Bun.spawn(["bun", "--hot", "src/server/index.ts"], {
    cwd: ROOT,
    stdout: "inherit",
    stderr: "inherit",
    stdin: "inherit",
  });

  const shutdown = () => {
    for (const watcher of watchers) watcher.close();
    serverProc.kill();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  const exitCode = await serverProc.exited;
  for (const watcher of watchers) watcher.close();
  process.exit(exitCode);
}

void startDev();
