# 🦃 TURKEY TIME!

> *"This Thanksgiving... the main course bites back."*

A Saturday Morning Cartoon Thanksgiving parody action brawler-shooter built with **Bun**, **TypeScript**, **HTML5 Retina Canvas 2D**, **Procedural Web Audio**, **SQLite**, and **WebSockets** — featuring original hand-drawn ink & gouache cartoon key art and 60fps cel-animated rebel turkeys!

**[Play Turkey Time online](https://turkey-time-bryanrice.replit.app)** · [Replit project](https://replit.com/@BryanRice/TurkeyTime)

To play with friends, select **ONLINE MULTIPLAYER → CREATE ROOM → COPY INVITE LINK**. Up to four players can join; everyone should enter the room before the host launches the match.

---

## 🚀 Quick Start (Mac / Chrome)

```bash
git clone https://github.com/revsmoke/TurkeyTime.git
cd TurkeyTime
bun install --frozen-lockfile
bun run start
```

Then open Chrome to **http://localhost:3000**!

*(For development with live auto-rebuild on edit, run `bun run dev`.)*

## Replit hosting

Import this GitHub repository into Replit. The included `.replit` configuration uses Bun 1.3, builds the client, and exposes the game server on port 3000.

Publish as a **Reserved VM / web server** with **public** access and a Replit-provided domain. All players must reach the same server because multiplayer rooms and game simulation live in memory. Multiple Autoscale instances would not share room codes. The build command is `bun install --frozen-lockfile && bun run build`; the production run command is `bun run src/server/index.ts`.

Open the published HTTPS URL, choose **ONLINE MULTIPLAYER**, create a room, and use **COPY INVITE LINK** to invite up to three friends. Join before the host launches the match. Secure WebSockets and invite URLs automatically use the published host; no tunnel or custom domain is needed. A keyboard is required for the current game controls.

Restarting or republishing the server ends active matches. The SQLite leaderboard is local to the running deployment; scores are not guaranteed to survive replacement or republishing. Durable leaderboard storage would need an external database.

See Replit's [deployment types](https://docs.replit.com/features/publishing/deployment-types) and [publishing storage guidance](https://docs.replit.com/category/replit-deployments).

---

## 🎮 Modes & Controls

### 1. Solo Campaign & Endless Buffet
- **Move:** `WASD`
- **Aim & Shoot:** Mouse + Hold Left Click *(or Pure Keyboard: `Arrow Keys` 8-way shoot / `J` smart auto-aim)*
- **Flutter-Dash (i-frames + Close Shave graze):** `Space` or `Right Click`
- **Feather Fury Special:** `E`
- **TURKEY TIME! Overdrive (at 100% Gravy Gauge):** `Q` or `Shift`
- **Shortcuts:** `M` Mute/Unmute · `T` Toggle Retro TV FX · `Esc` / `P` Pause

### 2. 2P Couch Co-Op (Two Turkeys, One Mac Keyboard!)
- **Player 1:** `WASD` Move · `Space` Shoot · `E` Flutter-Dash · `Q` Feather Fury / TURKEY TIME!
- **Player 2:** `Arrows` Move · `Enter` Shoot · `Right Shift` Flutter-Dash · `/` (or `Backspace`) Feather Fury / TURKEY TIME!
- **Gravy-Pot Revive:** When a turkey goes down, bump their wobbling copper pot for `1.5s` to pop them back into battle!

### 3. Online Multiplayer (Co-Op Kitchen Raid & Turkey Royale Versus)
- Click **ONLINE MULTIPLAYER** → **CREATE ROOM** to get a 4-letter code (like `GRAV` or `YAMS`).
- **Same Wi-Fi (Thanksgiving Living Room):** Click **COPY LINK** in the lobby to share your Mac's LAN URL (`http://<your-mac-ip>:3000`) with family on laptops/tablets!
- **Remote Family Across the Country (ngrok — 1 Command!):**
  ```bash
  bun run share
  ```
  Starts Turkey Time on `http://localhost:3000` **and** opens a public `https://*.ngrok-free.app` tunnel! The Online Lobby automatically detects your live ngrok URL and gives you a 1-click **COPY INVITE LINK** (`https://<your-ngrok-url>/?join=GRAV`) that drops family straight into your room!
- **In-Game Comic Emotes:** Press `1` (`GOBBLE!`), `2` (`BASTE THIS!`), `3` (`NEED REVIVE!`), `4` (`TABLES TURNED!`).

---

## 🦃 Meet the Unbasted Four

| Rebel Turkey | Role | Primary Weapon | Feather Fury Special |
| :--- | :--- | :--- | :--- |
| **Colonel Cluck** | All-Rounder | Cob-47 Kernel Rifle (5th-shot popcorn AoE) | Cranberry Napalm |
| **Tina "Wing-Fu" Gobble** | Speedster | Twin Drumstick Boomerangs | Feather Tornado |
| **Baron Von Butterbrawl** | Heavy Tank | Yams Cannon (explosive shells) | Royal Table-Flip |
| **DJ Drumstick** | Crowd Control | Bass-Drop Gobble Blaster (wall-ricochet) | Turntable Time-Scratch (3.5s freeze) |

---

## 🧪 Running Tests

```bash
# Build first: the server tests verify the generated client bundle
bun run build
bun run typecheck

# Unit test suite (66 tests across engine, AI, waves, audio, DB, WS rooms, input)
bun test

# End-to-end Chrome verification (Solo, 2P Co-Op, and 2-tab WebSocket Online Multiplayer)
PORT=3042 bun src/server/index.ts &
bash tests/e2e/verify-turkey-time.sh http://127.0.0.1:3042
```

Also view the live Vertical Slice Progress Dashboard at **http://localhost:3000/vertical-slice-dashboard.html**.
