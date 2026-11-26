# Pass 1 Shared Game Engine Plan — TURKEY TIME

## Scope & Owned Files
- `src/shared/physics.ts` (310 lines)
- `src/shared/waves.ts` (342 lines)
- `src/shared/ai.ts` (399 lines)
- `src/shared/engine.ts` (407 lines)
- `tests/unit/engine.test.ts` (326 lines)
- `tests/unit/waves.test.ts` (172 lines)
- `tests/unit/ai.test.ts` (188 lines)

Strictly untouched: `src/shared/types.ts`, `src/shared/constants.ts`, `src/client/*`, `src/server/*`.
Pure TypeScript only in `src/shared/` (no DOM, Canvas, or Bun APIs).

## Checklist

### Phase 1: TDD Red — Write Failing Tests First
- [x] Write `tests/unit/waves.test.ts` covering PRNG, physics helpers, wave spawning (Acts 1–3, boss scaling, `all_gravy`, endless), power-up drops, and combo scoring
- [x] Write `tests/unit/ai.test.ts` covering all 7 regular enemy archetypes, freeze/slip/turkeyTime/pan_ejected status effects, and multi-phase Chef Gordon Carvsey boss
- [x] Expand `tests/unit/engine.test.ts` (preserving Pass 0 compat) covering all 4 characters & Feather Fury specials, 5 power-ups, Flutter-Dash & Close Shave graze, TURKEY TIME overdrive, co-op Gravy-Pot Revive, solo gameover, hitstop, Royale PvP & broil ring, and `turbo_animaniac`
- [x] Run `bun test` to verify RED before implementation

### Phase 2: TDD Green — Modular Pure-TS Implementation
- [x] Implement `src/shared/physics.ts`
- [x] Implement `src/shared/waves.ts`
- [x] Implement `src/shared/ai.ts`
- [x] Implement `src/shared/engine.ts`

### Phase 3: Verification & Quality Check
- [x] Run `bun test` and ensure ALL unit tests (including `db.test.ts`, `server.test.ts`, `audio.test.ts`) pass GREEN (47 pass, 0 fail, 393 expect() calls)
- [x] Verify pure TypeScript compliance in `src/shared/` (zero `any`, zero DOM/Canvas/Bun APIs)
- [x] Verify line counts of every owned file (<420 lines max)
- [x] Update plan checkboxes and send concise summary via `send_message`
