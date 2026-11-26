# PLAN — Pass 1 & 2 Broadcast UI Shell, Menus, Controls & Main Game Loop

## Scope & Owned Files
- `public/index.html`
- `public/styles.css`
- `src/client/input.ts`
- `src/client/ui/titleUi.ts`
- `src/client/ui/lobbyUi.ts`
- `src/client/ui/modalsUi.ts`
- `src/client/main.ts`
- Unit test: `tests/unit/input.test.ts` (TDD for `src/client/input.ts`)

## Constraints
- Every file strictly under 420 lines (never > 500 lines).
- Strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`, `verbatimModuleSyntax: true`), zero `any`.
- Zero XSS: strictly use `textContent` and safe DOM builders (`document.createElement`), never interpolate dynamic data into `innerHTML`.
- Authentic 1990s Saturday Morning Cartoon Broadcast visual language (`#1A100C` ink borders, `5px 5px 0 #1B110D` comic shadows, `Bangers` / `Fredoka` / `Patrick Hand`).

## Checklist
- [x] Step 1: Write RED unit tests for input controls (`tests/unit/input.test.ts`) covering Solo (Mouse+KB, Pure KB Arrows, J auto-aim, Space/RMB dash, E fury, Q/Shift Turkey Time), Local 2P (P1 & P2 mappings + ovenMeter>=100 switching), canvas coordinate mapping, and `<input>` typing guard; verify RED via `bun test`.
- [x] Step 2: Implement `src/client/input.ts` (<220 lines) and verify GREEN via `bun test tests/unit/input.test.ts`.
- [x] Step 3: Build `public/index.html` (<80 lines) and `public/styles.css` (<410 lines) with 16:9 retro-TV bezel stage, DPR canvas, top-right TV toolbar pills, portrait quadrant cropping helpers, and full Saturday Morning Cartoon comic styling.
- [x] Step 4: Implement `src/client/ui/titleUi.ts` (<320 lines): Title Screen over `title-splash.jpg` with mini live Top-3 SQLite leaderboard strip, and Character Select screen (Solo & Local 2P columns, Episode selector, Chaos Modifiers, Start button).
- [x] Step 5: Implement `src/client/ui/lobbyUi.ts` (<320 lines): Online Multiplayer Lobby with name/portrait picker, Kitchen Raid vs Turkey Royale toggle, Create/Join Room + Open Rooms list, Room Code badge, LAN Share URL with Copy button, Squad Roster with Host crown & Ready check, Ready toggle & Host Launch button.
- [x] Step 6: Implement `src/client/ui/modalsUi.ts` (<350 lines): Comic Controls & Cast Manual, Full Feast Leaderboard Modal with mode filter tabs, Pause Overlay, and Victory/Game Over End Card over `card-end-backdrop.jpg` with stamp, Carvsey gag, score submit + rank badge.
- [x] Step 7: Implement `src/client/main.ts` (<410 lines): Asset/FX/Audio bootstrap, API hydration, `createWsRoomClient` integration, DPR Retina scaling, 60fps fixed-timestep local loop + 33ms online input/snapshot loop, dynamic music moods, `1-4` online emotes, hotkeys (`M`, `T`, `Esc`/`P`), and `window.__TURKEY_TIME__` getter.
- [x] Step 8: Run `bun test`, verify line counts on every owned file (<420 lines), check for any TypeScript errors in our owned files, and update plan checkboxes.
