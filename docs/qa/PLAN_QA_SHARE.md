# QA Share/Ngrok Update Plan

- [x] Run `bun test` and verify 63 tests pass with 0 failures (63 pass, 0 fail, 534 expect calls)
- [x] Check line counts of `src/client/net/shareUrl.ts` (58), `src/server/routes.ts` (201), `src/client/ui/lobbyUi.ts` (294), `src/client/main.ts` (437), `scripts/share-ngrok.sh` (24) — all strictly < 500 lines
- [x] Audit `shareUrl.ts`, `lobbyUi.ts`, `main.ts`, `routes.ts`, and `share-ngrok.sh` for XSS or unsafe URL handling — clean (`textContent`-only DOM rendering, strict `/^[A-Z0-9]{4}$/` join-code validation, `^https?://` tunnel URL check, no `innerHTML`/`href` sinks)
- [x] Verify bundle build (`bun scripts/build.ts` succeeded in 8.5ms; note `bunx tsc` blocked by sandbox cwd error and no local `tsc` binary)
- [x] Send concise pass/fail verdict (<8 lines) to parent
