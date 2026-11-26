# QA Report — Pass 0 (Walking Skeleton)

**Verdict: PASS (Conditional — 2 small fixes before Pass 1)**

## 1. Line Count Audit (Limit: 500 lines)
- **PASS** — 17 authored files under `src/`, `public/`, `scripts/`, `tests/` (2,241 lines total).
- Largest files: `src/client/render/turkeyRenderer.ts` (284), `public/styles.css` (275), `src/server/db.ts` (224), `src/server/index.ts` (179), `src/client/render/ink.ts` (158), `src/server/routes.ts` (157). Zero violations.

## 2. Tests, Build & Typecheck
- **`bun test`**: **PASS** — 13/13 pass, 0 fail, 72 assertions (`db.test.ts`: 3, `engine.test.ts`: 4, `server.test.ts`: 6).
- **Client build**: **PASS** — `bun scripts/build.ts` built `dist/client.js` (9,677 B) in 7.5ms. *(Note: `bun run build` hit a sandbox parent-dir read error on `/Users/twoedge/Dev/`, not a code defect.)*
- **`bun run typecheck` (`bunx tsc --noEmit`)**: **NOT VERIFIED** — `node_modules/` is not installed yet (no `bun.lock` or local `tsc`). Also `tsconfig.json` specifies `"types": ["bun-types"]` while `package.json` declares `"@types/bun"`.
- **Live browser QA (`playwright-cli`)**: **SKIPPED IN SANDBOX** — loopback/unsandboxed permission timed out; run live Playwright verification in Pass 1 (or outside sandbox).

## 3. Code & Security Audit
- **SQL Injection (`src/server/db.ts`)**: **CLEAN** — All `bun:sqlite` queries use positional `?N` bindings; WAL mode & indexes configured properly.
- **XSS (`src/client/main.ts`)**: **CLEAN** — Leaderboard and HUD updates use `document.createElement` + `textContent` only (zero `innerHTML`).
- **Path Traversal & Static Serving (`src/server/index.ts`)**: **CLEAN** — `safeResolve()` blocks `/../package.json` (404) and directories `/assets/art` (404).
- **Asset Paths (`public/index.html`, `public/assets/art/*.jpg`)**: **CLEAN** — `/styles.css`, `/dist/client.js`, `/vertical-slice-dashboard.{html,json}`, and all 8 cartoon `.jpg` assets in `public/assets/art/` exist and serve `200` (`image/jpeg` for art).
- **Shared Engine Purity (`src/shared/`)**: **CLEAN** — Zero DOM, Bun, or Node imports; deterministic 60Hz `stepWorld()` with diagonal normalization and bounds clamping.

## 4. Must-Fix Items Before Pass 1
1. **Install dev deps & verify `typecheck`**: Run `bun install` and `bun run typecheck` (`bunx tsc --noEmit`); adjust `tsconfig.json` `"types"` if needed for `@types/bun`.
2. **Tighten score numeric validation (`src/server/routes.ts:68-82`)**: `Number(data.score)` coerces `null`/`""`/`false` to `0`, allowing `{ playerNames: "X", score: null }` to return `201`. Require `typeof data.score === "number"` (and similarly guard optional `actReached`/`maxCombo`).

## 5. Non-Blocking Polish Notes (Track into Pass 1)
- `src/server/routes.ts:120`: Use `url.searchParams.get("limit") || "10"` so `?limit=` defaults to `10` instead of clamping `0 -> 1`.
- `src/server/routes.ts:102`: Wrap `ctx.repo` calls in `try/catch` to return a JSON `500` envelope on unexpected SQLite errors.
- `src/client/render/turkeyRenderer.ts:263`: Clamp/flip the speech bubble when turkey nears `maxX` (currently clips past 1280px).
- `vertical-slice-dashboard.json:147`: Subtask says "12 Pass 0 unit tests"; actual count is 13.
