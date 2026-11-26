# TURKEY TIME — Master Project Plan

## Phase 1: Design Council & Architecture
- [x] Consult `game-director` on core game loop, comedy, characters, levels, bosses, and multiplayer modes (`docs/design/GAME_DESIGN.md`)
- [x] Consult `cartoon-art-director` on Saturday Morning Cartoon visual pipeline, cel-shading, ink animation, and generated key art briefs (`docs/design/ART_DIRECTION.md`)
- [x] Consult `game-architect` on vertical-slice plan, Bun/TS/Canvas/WebSocket/SQLite architecture, TDD strategy, and Web Audio cartoon SFX (`docs/design/ARCHITECTURE.md`)
- [x] Synthesize council outputs, resolve any conflicts (aligned Unbasted Four character portraits & Chef Gordon Carvsey across art & game specs), and finalize concrete vertical-slice implementation plan

## Phase 2: Hand-Drawn Cartoon Art Production
- [x] Generate Saturday Morning Cartoon key art assets via `image-generator` (title card, painted backdrops, character portraits, boss portraits, victory/defeat cards)
- [x] Inspect all generated artwork to ensure cohesive hand-drawn cartoonist quality

## Phase 3: Pass 0 — Walking Skeleton (Vertical Slice)
- [x] Initialize Git repo, package.json, TypeScript/Bun build + test setup, and `vertical-slice-dashboard.html` / `.json`
- [x] Write failing unit & Playwright browser tests first (TDD Red)
- [x] Build full-stack walking skeleton (Bun server + SQLite leaderboard/rooms + WebSocket + Canvas title/arena + health API) until tests pass (TDD Green)
- [x] Assign QA Review agent to review Pass 0 code and browser console output (fixed strict number validation, empty limit param, and try/catch in `src/server/routes.ts`)

## Phase 4: Pass 1 — Playable Single-Player Cartoon Action Core
- [x] Write failing unit tests for turkey movement, shooting, squash-and-stretch physics, enemy AI, waves, combos, and scoring (TDD Red)
- [x] Implement hand-inked procedural cartoon renderer (thick wobbling ink lines, cel shading, smear frames, speech bubbles, comic popups, animated painted backdrops)
- [x] Implement playable Turkey Rebel Squad characters, Thanksgiving enemy roster, power-ups, and multi-stage wave progression + Chef Boss fight
- [x] Implement procedural Web Audio Saturday Morning Cartoon soundtrack & Foley SFX (slide whistles, boings, splats, brass stingers, gobbles)
- [x] Run unit tests + Playwright browser verification + QA Review agent

## Phase 5: Pass 2 — Local 2P Co-op & Online Multiplayer Rooms
- [x] Write failing unit & integration tests for 2-player local co-op and WebSocket room creation/join/sync (TDD Red)
- [x] Implement Local 2P Co-op ("Couch Coop — 2 Turkeys, 1 Keyboard") AND Online Multiplayer Room Codes over WebSockets + persistent High-Score Feast Leaderboard in SQLite
- [x] Run unit tests + Playwright multi-client browser verification + QA Review agent

## Phase 6: Pass 3 — Cartoon Polish, Title Showpiece, Boss Banter & Final QA
- [x] Add Saturday Morning Cartoon "TV Broadcast" intro/episode title card, witty banter overlays, pause/controls/how-to-play comic manual, unlockable chaos modifiers, and responsive scaling
- [x] Full Playwright end-to-end visual + console + gameplay verification across desktop Chrome viewport
- [x] Final QA Review agent pass & session summary for Bryan (`docs/qa/QA_FINAL.md`: PASS — 47/47 files <500L, 59/59 unit tests / 524 assertions, 0 browser console errors across 2-tab WebSocket E2E)
