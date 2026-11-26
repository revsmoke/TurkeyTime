# Pass 1 Plan — Saturday Morning Cartoon Canvas Renderer (`src/client/render/`)

## Goal
Build a cohesive, hand-inked 1990s Saturday Morning Cartoon Canvas 2D rendering pipeline (Cuphead + Chuck Jones + Animaniacs) strictly under `src/client/render/`, keeping every file `< 430` lines and preserving Pass 0 compatibility.

## Checklist
- [x] 1. Extend `src/client/render/ink.ts` with halftone pattern, wobbly comic panel/rect, comic stroked text, jagged starburst, smear crescent, four-point glint, and dizzy stars while preserving all Pass 0 exports.
- [x] 2. Create `src/client/render/assets.ts` with `createEmptyAssets`, `loadArtAssets` (all 8 `/assets/art/*.jpg` with graceful null fallback & timeout guard), and `drawPortraitMedallion` (circular clip + 2×2 quadrant 1.08× zoom crop + ink ring).
- [x] 3. Create `src/client/render/backdrop.ts` (+ `hazards.ts` helper) with `drawBackdrop` (Acts 1–3 + warm wash + drifting autumn leaves + Royale Broil Ring), `drawDecals`, `drawHazards` (gravy puddles, frying pans, parade balloons, rotisserie laser, Royal Banquet Table), and `drawPostBroadcastFx` (Turkey Time speed lines + CRT/paper grain).
- [x] 4. Upgrade `src/client/render/turkeyRenderer.ts` (+ `turkeyAccessories.ts` helper) with `drawTurkey` (7 articulated parts, cel shading, spring snood, all 4 character outfits/accessories, dash smear, Turkey Time aura, Pardon Seal, Tina Feather Tornado, Gravy-Pot downed/revive state, Big-Head mode) + Pass 0 compat exports (`drawArenaBackdrop`, `drawHeroTurkey`, `drawIdleTurkey`).
- [x] 5. Create `src/client/render/enemyRenderer.ts` (+ `bossRenderer.ts` helper) with `drawEnemy` for all 8 enemy kinds (`sous_chef`, `casserole_blob`, `mini_casserole`, `gelatin_mold`, `pilgrim_musketeer`, `gravy_boat`, `knife_ninja`, `boss_carvsey` + pop-up thermometer crit), plus `pan_ejected`, frozen disco cube, slipping dizzy state, and Big-Head support.
- [x] 6. Create `src/client/render/fxRenderer.ts` (+ `projectileRenderer.ts` helper) with `createFxSystem` (event ingestion, feather/smoke/gravy/confetti/pan particles, comic starburst popups), `drawProjectiles` (all 14 projectile kinds + motion smears), and `drawPowerUps` (all 5 power-up comic badges).
- [x] 7. Create `src/client/render/hudRenderer.ts` (+ `hudCards.ts` helper) with `drawHud` (P1/P2–P4 medallions, Feather Hearts + Roast-O-Meter, Fury ring, power-up badge, Episode/Wave/Score/Combo ribbon, Gravy-Boat Turkey Time gauge, Boss Carvsey HP bar, Speech Bubble Banter panel, TTV Ch. 11 LIVE bug).
- [x] 8. Create `src/client/render/sceneRenderer.ts` with `renderGameFrame` orchestrating camera shake, layered pipeline, Y-sorted entities, Act Intro title card, post-FX, and HUD.
- [x] 9. Verify every file under `src/client/render/` is `< 430` lines (max 400 lines), verify browser bundle via `Bun.build` to `/tmp/tt-check`, run full 4-player/all-entity render smoke test (`20,891` Canvas calls, 0 errors), and run `bun test` (`47 pass, 0 fail`).
