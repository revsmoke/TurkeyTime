# QA Review Plan: Expanded Kitchen & Wave 1 Pacing

- [x] Run `bun test` and verify all 66 tests pass (0 failures)
- [x] Audit TypeScript type safety (manual + `tsc` check)
- [x] Check line counts of all modified files (confirm ALL < 500 lines)
- [x] Audit mouse aim world-space offset (`camX`/`camY`) for NaN/out-of-bounds bugs
- [x] Audit offscreen enemy pointers for NaN/division-by-zero/out-of-bounds bugs
- [x] Audit 2P midpoint leash logic for NaN/out-of-bounds bugs
- [x] Write concise QA report and send PASS/FAIL verdict (<8 lines)
