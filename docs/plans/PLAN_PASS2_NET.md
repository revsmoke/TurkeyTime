# PLAN — Pass 2: Online Multiplayer Server & WebSocket Client

## Scope & Owned Files
- `src/server/roomManager.ts` (383 lines)
- `src/server/routes.ts` (177 lines)
- `src/server/index.ts` (230 lines)
- `src/client/net/apiClient.ts` (121 lines)
- `src/client/net/wsClient.ts` (202 lines)
- `tests/unit/roomManager.test.ts` (364 lines)
- `tests/unit/server.test.ts` (176 lines)

## Execution Checklist
- [x] Read contracts and existing files (`types.ts`, `engine.ts`, `contracts.ts`, `server/index.ts`, `server/routes.ts`, `apiClient.ts`, `server.test.ts`).
- [x] Write failing unit tests FIRST in `tests/unit/roomManager.test.ts` covering preset/random room codes, join/cap/character/ready/emote, host reassignment, solo+multiplayer start, 60Hz `stepRoom` + 20Hz snapshot event accumulation across 3 ticks, idle GC, and `createWsRoomClient`.
- [x] Run `bun test tests/unit/roomManager.test.ts` and confirm RED.
- [x] Implement `src/server/roomManager.ts` (<400 lines) with `RoomSocket` abstraction, preset/random room codes, lobby + game lifecycle, 60Hz loop + 20Hz snapshot event accumulation, idle GC, and clean `stop()`.
- [x] Implement `src/client/net/wsClient.ts` (<400 lines) matching `WsRoomClient` / `WsRoomCallbacks` from `src/client/contracts.ts`.
- [x] Update `src/client/net/apiClient.ts` to export `fetchRooms(): Promise<RoomSummary[]>`.
- [x] Update `src/server/routes.ts` to add `GET /api/rooms` via `RouteContext.listRooms()`.
- [x] Update `src/server/index.ts` to integrate `RoomManager` with `/ws` (`open`, `message`, `close`), `welcome` with `clientId`, `ping` -> `pong`, `GET /api/health` active room count, `GET /api/rooms`, and `roomManager.stop()` on `server.stop()`.
- [x] Expand `tests/unit/server.test.ts` with tests for `GET /api/rooms`, `GET /api/health` reflecting `activeRooms`, `welcome.clientId`, and WS room lifecycle via `wsHandler`.
- [x] Run full `bun test` suite and verify all tests pass GREEN (59 pass, 0 fail, 524 expect() calls across 8 files).
- [x] Verify every modified/created file is strictly under 400 lines and check off all items.
