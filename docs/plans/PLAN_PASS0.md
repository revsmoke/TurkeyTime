# TURKEY TIME — Pass 0 (Walking Skeleton) Implementation Plan

> Strict TDD, <350 lines per file, zero stubs, real code across every vertical slice layer.

## Step 1: Repo & Toolchain Scaffolding
- [x] Initialize Git repository (`git init`) and create `.gitignore` (`node_modules/`, `data/*.sqlite*`, `dist/`, `.playwright-cli/`).
- [x] Create `package.json` with scripts (`dev`, `build`, `start`, `test`, `typecheck`) and TypeScript/Bun type devDependencies (`@types/bun`, `typescript`) or verify zero-dependency Bun TS support.
- [x] Create `tsconfig.json` targeting modern ESNext / DOM + Bun types with strict mode.
- [x] Create `scripts/build.ts` (production `Bun.build` compiling `src/client/main.ts` -> `dist/client.js`).
- [x] Create `scripts/dev.ts` (runs initial client build, watches `src/client` & `src/shared` for rebuilds, and spawns the Bun server cleanly).

## Step 2: Strict TDD — Write Failing Unit Tests First (RED)
- [x] Write `tests/unit/db.test.ts` covering `SqliteScoreRepository` with `:memory:` DB (3 seeded rows `CLUCK` 12450 / `TINA` 9800 / `BARON` 7200, `addScore` inserts & returns accurate rank, `getTopScores` sorts DESC & filters by mode and limit).
- [x] Write `tests/unit/server.test.ts` covering `createServer({ port: 0, dbPath: ":memory:" })` (`GET /api/health` returns 200 `{ ok: true, dbOk: true }`, `GET /api/scores` returns seeded rows, `POST /api/scores` validates bad input & persists valid score, `GET /api/lan-info`, and `/ws` ping -> pong).
- [x] Write `tests/unit/engine.test.ts` covering `createInitialState()` and `stepWorld()` (turkey moves with input, clamps inside arena bounds, updates bob phase & 8fps boil tick).
- [x] Run `bun test` and confirm all tests FAIL (RED) before writing implementation files.

## Step 3: Implement Shared Simulation Layer (`src/shared/`)
- [x] Implement `src/shared/types.ts` (clean TypeScript contracts for entities, inputs, `GameState`, score payloads, health/lan-info responses, WS messages).
- [x] Implement `src/shared/constants.ts` (1280×720 virtual stage bounds, arena padding, palette hex tokens, turkey movement speed, fixed timestep `1/60`, boil FPS `8`).
- [x] Implement `src/shared/engine.ts` (`createInitialState()` and pure deterministic `stepWorld(state, input, dt)` with movement, velocity/facing, bounds clamping, squash/bob animation, and boil tick).

## Step 4: Implement Server & Persistence Layer (`src/server/`)
- [x] Implement `src/server/db.ts` (`ScoreRepository` interface + `SqliteScoreRepository` with `bun:sqlite` WAL mode, schema creation, idempotent 3-row funny seed, `getTopScores`, `addScore` returning rank, `ping`, `close`).
- [x] Implement `src/server/routes.ts` (`/api/health`, `/api/scores` GET/POST with input validation, `/api/lan-info` with local IPv4 detection).
- [x] Implement `src/server/index.ts` (`createServer(options)` returning handle with `server`, `port`, `db`, `stop()`; serves `public/`, `dist/`, `vertical-slice-dashboard.html`, `vertical-slice-dashboard.json`, `/api/*`, and `/ws` ping->pong; auto-starts only when `import.meta.main`).

## Step 5: Implement Client Shell, Comic Chrome & Hand-Inked Canvas (`public/`, `src/client/`)
- [x] Create `public/index.html` (Google Fonts `Bangers`, `Fredoka`, `Patrick Hand`, Espresso retro-TV bezel around 16:9 `1280×720` stage canvas, live Pass 0 server status & leaderboard HUD panel, TTV Ch. 11 bug).
- [x] Create `public/styles.css` (comic-chrome tokens from `ART_DIRECTION.md`, thick `#1A100C` ink borders, `5px 5px 0 #1B110D` hard drop shadows, responsive 16:9 TV bezel framing).
- [x] Create `src/client/net/apiClient.ts` (typed fetch client for `/api/health`, `/api/scores`, `/api/lan-info` + WS ping helper).
- [x] Create `src/client/render/ink.ts` (`boilJitter`, `drawContactShadow`, `drawWobblyPath`, cel-shaded fill/rim/shadow helpers with round caps/joins).
- [x] Create `src/client/main.ts` (Retina DPR canvas loop capped at 2x, keyboard movement for Pass 0 turkey, animated hand-inked bouncing cartoon turkey with boiling ink lines & wagging snood, live `/api/health` + `/api/scores` + `/ws` ping display).

## Step 6: Vertical Slice Dashboard & Final Verification (GREEN)
- [x] Copy `vertical-slice-dashboard.html` into repo root and wire it to fetch `./vertical-slice-dashboard.json` over HTTP.
- [x] Create `vertical-slice-dashboard.json` tailored for TURKEY TIME (Passes 0–3, 6 layers) with Pass 0 cells marked `done`.
- [x] Run `bun scripts/build.ts` (`dist/client.js` built in 11.7ms) and `bun test` — verified 13/13 tests pass GREEN (72 expect calls) with zero background servers running.
- [x] Verify line counts on all created code files (`<= 284` lines, well below 350) and check off all checkboxes in `docs/plans/PLAN_PASS0.md`.
