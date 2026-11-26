# QA Plan — Pass 0 (Walking Skeleton)

- [x] 1. Audit line counts of all `.ts`, `.html`, `.css` files under `src/`, `public/`, `scripts/`, `tests/` (verify zero authored files exceed 500 lines)
- [x] 2. Inspect `package.json`, run `bun test`, `bun run build`, and typecheck (`bun run typecheck` or `bunx tsc --noEmit`)
- [x] 3. Code review key files (`src/server/index.ts`, `src/server/db.ts`, `src/server/routes.ts`, `src/shared/engine.ts`, `src/client/main.ts`, `public/index.html`, `vertical-slice-dashboard.json`, plus any other authored source files & asset paths in `public/assets/art/*.jpg`) for bugs, error handling, XSS/injection, and broken asset paths
- [x] 4. Run live browser verification via `playwright-cli` (attempted; blocked by sandbox loopback/permission timeout — documented in QA report)
- [x] 5. Write concise QA report (< 100 lines) to `docs/qa/QA_PASS0.md` with PASS/FAIL verdict and must-fix items
- [x] 6. Send concise verdict (< 12 lines) to parent agent
