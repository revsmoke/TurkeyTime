# Final QA Review Plan — TURKEY TIME

- [x] 1. Modularity & Line-Count Audit: verify every authored `.ts`, `.html`, `.css`, `.sh` file in `src/`, `public/`, `scripts/`, `tests/` is strictly < 500 lines.
- [x] 2. Build, Type-Safety & Unit Test Gate: run `bun scripts/build.ts`, `bunx tsc --noEmit`, and `bun test`; verify 0 failures and record exact pass & assertion counts.
- [x] 3. Security & Code Hygiene Audit:
  - [x] Confirm zero `innerHTML` XSS vectors in `src/client/ui/`.
  - [x] Confirm parameterized SQLite queries in `src/server/db.ts`.
  - [x] Confirm safe path resolution in `src/server/index.ts`.
  - [x] Confirm strict input validation in `src/server/routes.ts`.
  - [x] Confirm pure DOM-free and Bun-free code in `src/shared/`.
- [x] 4. Asset, Dashboard & Visual Evidence Audit:
  - [x] Verify all 8 hand-drawn cartoon art assets exist and are non-empty in `public/assets/art/`.
  - [x] Verify `vertical-slice-dashboard.json` has all passes truthfully marked `done`.
  - [x] Verify all 7 required E2E Playwright screenshots exist and are valid in `docs/qa/screenshots/`.
- [x] 5. Write concise final QA sign-off report (< 100 lines) to `docs/qa/QA_FINAL.md` with PASS/FAIL verdict.
- [x] 6. Update plan checkboxes and send concise verdict (< 12 lines) to parent agent.
