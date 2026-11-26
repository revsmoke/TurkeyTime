# TURKEY TIME — Technical Architecture & Vertical-Slice Plan

> Pragmatic, zero-friction architecture for a 60fps Saturday Morning Cartoon Thanksgiving action game in Chrome (Apple Silicon Mac) supporting **Single Player**, **Local 2P Co-op**, and **Online Multiplayer**.

---

## 1. Tech Stack (Zero-Friction, Single-Process Bun)

| Layer | Choice | Why |
|---|---|---|
| **Runtime & Server** | **Bun 1.3.14** (`Bun.serve`) | One binary serves static assets, REST API (`/api/*`), and native WebSockets (`/ws`) on a single port (`:3000`). Zero CORS/proxy glue. |
| **Frontend Build** | **Native `Bun.build`** (no Vite) | Sub-25ms TS->ESM browser builds with `scripts/dev.ts` (`fs.watch` + `bun --hot` server). One command: `bun run dev` or `bun run start`. |
| **Database** | **`bun:sqlite`** (WAL mode) | Zero external daemon; stores persistent leaderboard & run history in `data/turkeytime.sqlite` behind a `ScoreRepository` interface (SurrealDB-swappable). |
| **Rendering** | **HTML5 Canvas 2D** | Logical `1280×720` stage scaled by `devicePixelRatio` (crisp Retina 2x on MacBook Pro). Hybrid pipeline: preloaded generated key art (`public/assets/`) + procedural hand-inked rigs/FX. |
| **Simulation** | **Fixed-Timestep TS (`1/60s`)** | Deterministic shared engine (`src/shared/`) with clamped accumulator (`<=0.1s`) + client render interpolation for silky 60/120Hz Chrome playback. |
| **Audio** | **Procedural Web Audio API** | Zero MP3/asset failures. Lazy-unlocked on first gesture; master/BGM/SFX buses with 136 BPM cartoon swing scheduler + Foley synths. |
| **Testing** | **`bun:test` + Playwright CLI** | Pure `src/shared` unit tests in milliseconds; headless Chromium E2E checks for canvas rendering, zero console errors, audio unlock, and 2-tab WS sync. |

### Scripts (`package.json`)
- `bun run dev` — builds client bundle on file change + runs Bun HTTP/WS server on `http://0.0.0.0:3000`.
- `bun run build` — minified production client bundle -> `dist/client.js`.
- `bun run start` — builds if needed + starts production server.
- `bun test` — runs `tests/unit/**/*.test.ts` (TDD red/green gate).
- `bun run test:e2e` — runs Playwright CLI browser verification against live server.

---

## 2. Modular File Layout (Strict Rule: Every File `<500` Lines, Target `<300`)

```text
TurkeyTime/
├── public/
│   ├── index.html                  # Shell canvas + crisp cartoon font/CSS
│   └── assets/                     # Generated key art (title, backdrops, portraits)
├── scripts/
│   └── dev.ts                      # Single-command Bun.build watcher + server launcher
├── src/
│   ├── shared/                     # 100% pure TS (NO DOM, NO Canvas, NO Bun APIs)
│   │   ├── types.ts                # Entities, inputs, snapshots, WS message contracts
│   │   ├── constants.ts            # Stage bounds, characters, weapons, wave tables
│   │   ├── physics.ts              # Movement, squash/stretch springs, AABB/circle hits
│   │   ├── ai.ts                   # Enemy behaviors, targeting, Chef Boss state machine
│   │   ├── waves.ts                # 3-Act wave spawner, power-ups, combo/score rules
│   │   └── engine.ts               # Deterministic stepWorld(state, inputs, dt)
│   ├── client/
│   │   ├── main.ts                 # Bootstrap, game loop, state router, input bindings
│   │   ├── input.ts                # P1/P2 shared-keyboard + mouse/gamepad polling
│   │   ├── render/
│   │   │   ├── assets.ts           # Preloader for public/assets/* with graceful fallback
│   │   │   ├── ink.ts              # Wobbly 3px ink strokes, cel-fill, squash transforms
│   │   │   ├── backdrop.ts         # Painted backdrop parallax, camera, screen-shake, CRT
│   │   │   ├── turkeyRenderer.ts   # Procedural Turkey Squad rigs, smear frames, revives
│   │   │   ├── enemyRenderer.ts    # Thanksgiving foes + multi-phase Chef Boss rig
│   │   │   ├── fxRenderer.ts       # Gravy splats, feathers, comic popups ("GOBBLE!", "BONK!")
│   │   │   └── hudRenderer.ts      # Portraits, HP drumsticks, combo meter, boss bar
│   │   ├── audio/
│   │   │   ├── audioEngine.ts      # AudioContext lifecycle, master/BGM/SFX gain, mute
│   │   │   ├── musicLoop.ts        # 136 BPM brass/banjo/pizzicato/tuba swing loop
│   │   │   └── foleySfx.ts         # Slide-whistle, boing, gobble FM, splat, pan clang, cheer
│   │   ├── net/
│   │   │   ├── apiClient.ts        # Typed fetch for /api/health, /api/scores, /api/rooms
│   │   │   └── wsClient.ts         # Auto-reconnect WS room client + snapshot buffer
│   │   └── ui/
│   │       ├── menuUi.ts           # Title screen, mode select, character select
│   │       ├── lobbyUi.ts          # Online room create/join code + LAN share URL
│   │       ├── broadcastUi.ts      # Saturday Morning TV intro, Act cards, boss banter
│   │       └── comicModalUi.ts     # Pause, controls/lore comic manual, leaderboard
│   └── server/
│       ├── index.ts                # Bun.serve static + REST + WS upgrade router
│       ├── db.ts                   # ScoreRepository interface + bun:sqlite WAL impl
│       ├── routes.ts               # /api/health, /api/scores, /api/rooms, /api/lan-info
│       └── roomManager.ts          # 4-letter rooms, 60Hz authoritative loop, 20Hz broadcast
└── tests/
    ├── unit/                       # engine, physics, waves, ai, db, roomManager tests
    └── e2e/                        # Playwright CLI smoke, gameplay & 2-client WS scripts
```

---

## 3. Core Runtime, Netcode & Audio Architecture

### Simulation & Rendering Separation
- `src/shared/engine.ts` owns all gameplay state (`GameState`) and emits transient `GameEvent[]` (`"gobble"`, `"splat"`, `"bonk"`, `"clang"`, `"combo_up"`, `"boss_phase"`, `"revive"`).
- **Single Player & Local 2P Co-op**: Run `stepWorld()` locally in Chrome at 60Hz (`FIXED_DT = 1/60`), consuming P1 & P2 keyboard inputs with zero network latency.
- **Render Loop**: `requestAnimationFrame` draws interpolated positions (`lerp(prev, curr, alpha)`) onto a DPR-scaled Canvas (`canvas.width = 1280 * dpr`, `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)`).

### Online Multiplayer (Server-Authoritative Rooms over `/ws`)
- **Room Codes**: 4-character readable codes (`A-Z` excluding `O/I/L`, e.g., `GOBL`, `YAMS`), supporting 2–4 turkeys, host start/ready, character pick, and disconnect cleanup (idle rooms GC after 5m).
- **Tick & Sync**:
  1. Clients send compact `InputFrame` (`{ type: "input", seq, dx, dy, aimX, aimY, fire, dash, special, revive }`) on input edge or every 33ms.
  2. Server steps each active room's `GameState` at **60Hz** via `stepWorld()` (~0.2ms/room).
  3. Server broadcasts `Snapshot` at **20Hz** (50ms) containing entity transforms, HP, score/combo, wave/boss state, `ackSeq`, and that window's `GameEvent[]` (triggers client Foley SFX & comic popups).
  4. Client keeps a 2-snapshot interpolation buffer (~60ms delay) for buttery movement across Wi-Fi or internet tunnels.

### REST & Persistence Contract (`bun:sqlite`)
- `GET /api/health` -> `{ ok: true, uptimeMs, activeRooms, dbOk: true }`
- `GET /api/scores?mode=all&limit=10` -> Top scores sorted by `score DESC`
- `POST /api/scores` -> Validates `{ playerNames, mode, score, actReached, maxCombo, chaosModifiers }`, persists to `scores` table, returns rank.
- `GET /api/rooms` / `POST /api/rooms` -> Lists joinable public rooms or reserves a new 4-letter code.
- `GET /api/lan-info` -> Returns detected local IPv4 + port so the Lobby UI displays a one-click LAN URL.
- **Repository Abstraction**: `src/server/db.ts` exports `ScoreRepository` so `SqliteScoreRepository` can later swap to SurrealDB with zero route changes.

### Procedural Web Audio Cartoon Engine
- **Buses**: `MasterGain` -> `Destination`; child buses `MusicGain` (ducked `-6dB` during boss banter/stingers) and `SfxGain` with compressor limiter to prevent clipping during hectic waves.
- **Music (`musicLoop.ts`)**: Lookahead Web Audio scheduler (`25ms` poll, `100ms` schedule window) playing a 136 BPM cartoon swing loop (sawtooth+lowpass brass hits, Karplus/triangle banjo plucks, sine+triangle walking tuba, noise brush snare) that shifts tempo/key for the Chef Boss!
- **Foley (`foleySfx.ts`)**: Zero audio files—synthesized slide-whistle (exponential pitch glide), boing spring (vibrato sine), gobble (AM/FM warbled triangle), gravy splat (bandpass noise burst + pitch drop), pan clang (detuned square partials + highpass decay), and crowd cheer (chorused bandpass noise swell).

---

## 4. Vertical Slice Delivery Plan (Pass 0 -> Pass 3)

Every pass starts with **TDD Red** (`bun test` + Playwright CLI script) and finishes **Green** + **QA Review** with a fully runnable app and zero console errors.

| Pass | Scope & Deliverable | Verification Gate |
|---|---|---|
| **Pass 0: Walking Skeleton** | Repo init, `package.json`, `tsconfig.json`, `scripts/dev.ts`, `vertical-slice-dashboard.{html,json}`, `bun:sqlite` schema + `ScoreRepository`, `/api/health`, `/api/scores`, `/ws` echo/room ping, DPR Canvas booting with live server status, seeded leaderboard row, and 1 animated idle turkey. | `bun test` (DB + health + WS) green; Playwright loads `/`, asserts canvas > 0px, live DB score visible, 0 console/page errors. |
| **Pass 1: Single-Player Action Core** | Full `1280×720` arena, `WASD`/Arrows + Mouse/Space aim-fire-dash-special, Turkey Rebel Squad (distinct stats/specials), squash-and-stretch physics, Thanksgiving enemy roster, 3 Acts + multi-phase Chef Boss, power-ups, combo announcer, hybrid key-art + hand-inked renderer, full Web Audio music & Foley. | `bun test` covers movement, hitboxes, waves, boss phases, scoring; Playwright plays title -> character select -> active combat -> score submit, capturing screenshots + 0 errors. |
| **Pass 2: Local 2P Co-op & Online Multiplayer** | Shared-keyboard Local 2P (P1 `WASD` + `F/G/Shift`, P2 `Arrows` + `K/L/RShift`), downed-turkey revive ring, online room create/join lobby, 60Hz server sim + 20Hz WS snapshot sync, co-op leaderboard persistence. | `bun test` covers 2P revive + `roomManager` 2-client sync; Playwright opens **2 concurrent browser tabs**, creates/joins a room code, verifies synchronized movement & shared score. |
| **Pass 3: Saturday Morning Polish** | TV broadcast intro & episode title cards, witty Chef Boss banter overlays, comic-book controls/lore modal, toggleable CRT scanline/film-grain filter, difficulty & chaos modifiers (e.g., *Extra Gravy*, *Turbo Gobble*), responsive viewport scaling. | Full Playwright visual/a11y/console audit across desktop Chrome viewport + audio mute/unmute + pause/resume + leaderboard reload persistence check. |

---

## 5. Thanksgiving Online Playability (Sharing with Family)

1. **Same House Wi-Fi (0-Second Setup)**: Server binds `0.0.0.0:3000`. The Online Lobby calls `/api/lan-info` and displays `http://<mac-ip>:3000` + the 4-letter room code. Family opens Chrome on their laptop/tablet on the same Wi-Fi and joins immediately.
2. **Remote Family Across the Country (1-Command Tunnel)**: Run alongside `bun run start`:
   - `cloudflared tunnel --url http://localhost:3000` (free, no login, instant `https://*.trycloudflare.com` with automatic `wss://` WebSocket support), or `ngrok http 3000`.
3. **Permanent Cloud Hosting**: Deploy the single Bun app (`bun run start`) to Fly.io, Railway, or Render with one persistent disk mounted at `/app/data` for `turkeytime.sqlite`. Client automatically detects `location.protocol === "https:" ? "wss:" : "ws:"`.
