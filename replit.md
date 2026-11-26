# Running Turkey Time on Replit

## Preview in Replit

Run the existing Replit command, `bun run start`, to build the client and run the game server on port 3000. Preview and deployment use the same port and server.

The Bun runtime is included in both the Replit module list and the Nix package list, so deployment build and run commands have Bun available outside the editor too.

## Hosting multiplayer games

Keep the deployment on a single Reserved VM. The game server keeps active multiplayer rooms and game simulation in memory, so all players must connect to the same running server. Use the Replit-provided public URL when sharing a published game; secure WebSockets and room invite links use the current host automatically.

The existing `.replit` deployment settings build with `bun install --frozen-lockfile && bun run build` and start the server with `bun run src/server/index.ts` on port 3000 (exposed as port 80). Publishing or changing deployment settings requires a separate review.

## Local checks

```bash
bun install --frozen-lockfile
bun run build
bun run typecheck
bun test
```
