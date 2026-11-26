# Pass 1 Plan — Procedural Web Audio Cartoon Sound & Music (`TURKEY TIME`)

## Scope & Owned Files
- `src/client/audio/foleySfx.ts` (322 lines, <350)
- `src/client/audio/musicLoop.ts` (269 lines, <350)
- `src/client/audio/audioEngine.ts` (141 lines, <350)
- `tests/unit/audio.test.ts` (267 lines, <350)

## Execution Checklist

- [x] Read `src/client/contracts.ts`, `src/shared/types.ts`, and `docs/design/ARCHITECTURE.md` (Section 3 Audio)
- [x] Write implementation plan to `docs/plans/PLAN_PASS1_AUDIO.md`
- [x] **TDD RED**: Write comprehensive unit tests in `tests/unit/audio.test.ts` covering:
  - Headless no-op safety when `AudioContext` is undefined
  - `AudioController` lazy unlock, bus routing (`musicGain 0.26` / `sfxGain 0.55` -> `masterGain` -> `compressor` -> `destination`), suspend resume, mute/unmute, queued mood, stinger ducking
  - All Saturday Morning Cartoon Foley events in `foleySfx.ts` (character-specific `shoot`, `dash` slide-whistle, `close_shave`, `fury`, `turkey_time_ready` oven bell, `turkey_time_start` brass + FM gobble, `tables_turned` boing + pan clang + whistle, `enemy_hit`/`splat`, `enemy_ko`, `player_hit`, `pickup`, `veto_reflect`, `shing`, `popcorn`, `wave_clear`/`boss_ko`, `boss_phase`, plus `playUiClickSfx`)
  - Rapid-event throttling (e.g., max 1 `shoot` every 45ms)
  - `createMusicScheduler` lookahead scheduling (30ms interval / 120ms lookahead), all 6 moods (`menu`, `action`, `boss`, `turkey_time`, `victory`, `silent`), ducking, and clean stop
- [x] Run `bun test tests/unit/audio.test.ts` and confirm RED failure before implementation
- [x] Implement `src/client/audio/foleySfx.ts` (322 lines, zero `any`, 100% procedural Web Audio)
- [x] Implement `src/client/audio/musicLoop.ts` (269 lines, lookahead cartoon swing loops for all 6 moods)
- [x] Implement `src/client/audio/audioEngine.ts` (141 lines, matching `AudioController` contract)
- [x] **TDD GREEN**: Run `bun test tests/unit/audio.test.ts` and confirm all tests pass (7 pass, 0 fail, 195 expect() calls)
- [x] Verify line counts (<350 lines each) and strict TypeScript compliance
- [x] Update plan checkboxes and send concise summary report to caller
