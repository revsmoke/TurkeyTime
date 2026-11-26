# TURKEY TIME — Game Design Document

> **Tagline:** *"This Thanksgiving... the main course bites back."*
> **Tone:** 1990s Warner Bros / *Animaniacs* slapstick meets *TMNT: Turtles in Time* + *Cuphead* + *Enter the Gungeon*.

---

## 1. High Concept & Core Genre

**Genre:** Top-Down 2.5D Cartoon Arena Brawler-Shooter built for 60 FPS desktop Chrome on Mac.
**3-Second Hook:** Move around a giant cartoon Thanksgiving set, blast absurd culinary enemies, **Flutter-Dash** through flying butter & knives, fill your **Oven Timer**, and trigger **TURKEY TIME!** to flip tables and stuff the chefs into roasting pans.

### Core Gameplay Loop & Arcade Feel
- **Run & Blast:** Snappy 8-way movement with rubber-hose squash-and-stretch recoil, 4-frame input buffering, and crisp 45ms hitstop on big knockouts.
- **Flutter-Dash:** 0.28s invulnerability burst with floating feathers (0.7s cooldown); dashing within 36px of a projectile triggers a **"CLOSE SHAVE!"** slow-spark bonus (+15% Super Meter).
- **Readable Chaos:** Every enemy attack telegraphs for 0.45s–0.7s with bold red chalk floor rings or weapon glints (*SHING!*). No cheap hits.
- **Controls (Instant Mastery in Chrome):**
  - **Solo (Mouse + KB):** `WASD` Move | Mouse Aim + `LMB` Shoot (hold for auto-fire) | `Space` / `RMB` Flutter-Dash | `E` Feather Fury | `Q` / `Shift` TURKEY TIME!
  - **Solo (Pure KB):** `WASD` Move | `Arrows` 8-way Shoot (or `J` smart auto-aim) | `Space` Dash | `E` Fury | `Q` TURKEY TIME!
  - **Local 2P Co-Op (1 Mac Keyboard):** Smart cone auto-aim lets both players shred without a mouse:
    - **P1:** `WASD` Move | `Space` Shoot | `E` Flutter-Dash | `Q` Fury / TURKEY TIME!
    - **P2:** `Arrows` Move | `Enter` Shoot | `Right Shift` Flutter-Dash | `/` (or `Backspace`) Fury / TURKEY TIME!

---

## 2. Playable Rebel Turkeys (The Unbasted Four)

All four birds share responsive base handling (base speed `260 px/s`, `0.28s` Flutter-Dash i-frames) with distinct silhouettes, stats, primary weapons, and **Feather Fury** specials (`8s` cooldown).

| Rebel Turkey | Stats (HP / Spd / Dmg) | Visual Gag | Primary Weapon | Feather Fury Special | Signature One-Liners |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Colonel Cluck** *(All-Rounder)* | 3 HP / 1.0x / 1.0x | Camo bandana, aviator shades, corn-cob bandolier, chomps a carrot like a cigar | **Cob-47 Kernel Rifle:** Fast corn-kernel stream; every 5th shot pops into AoE popcorn | **Cranberry Napalm:** Calls down 5 whistling mortar strikes along aim path | *"I love the smell of sage in the morning!"* / *"You can't handle the baste!"* |
| **Tina "Wing-Fu" Gobble** *(Speedster)* | 3 HP / 1.18x / 0.9x | Red karate headband, oversized boxing gloves on wings, spinning tail fan | **Twin Drumstick Boomerangs:** Piercing dual arcs that slice on return (`0.5s` dash CD) | **Feather Tornado:** Invulnerable 2s whirlwind pulling foes in & flinging them into walls | *"White meat? Dark meat? How 'bout DEFEAT meat!"* / *"Carve THIS!"* |
| **Baron Von Butterbrawl** *(Heavy)* | 4 HP / 0.88x / 1.35x | Tiny powdered wig, monocle that pops off on hit, brass gravy blunderbuss | **Yams Cannon:** Heavy lobbed sweet-potato shells exploding in sticky marshmallow splash | **Royal Table-Flip:** Hefts a giant banquet table forward as a bulldozer shield | *"I requested my chef WELL DONE!"* / *"Indubitably un-stuffed!"* |
| **DJ Drumstick** *(Crowd Control)* | 3 HP / 1.05x / 0.95x | Backwards neon cap, boombox backpack, high-top sneakers, turntable visor | **Bass-Drop Gobble Blaster:** Wide sonic wattle-waves that ricochet off walls & knock foes back | **Turntable Time-Scratch:** Giant vinyl scratch freezes enemies for 3.5s in disco glow | *"Drop the beet—NOT the bird!"* / *"Yo, that roast was WACK!"* |

---

## 3. The Tables Are Turned — 3 Cartoon Episode Acts & Boss

Each Act runs **2–3 minutes** (3 escalating waves + interactive set-piece hazard) for a punchy 10-minute arcade campaign with massive replayability.

### Act 1 — *"TODAY'S EPISODE: BASTE THIS!"* (The Suburban Kitchen Ambush)
- **Arena:** Giant checkered countertop & dining hall table. Oversized salt/pepper shakers act as destructible cover; sizzling frying pans telegraph steam bubbles (`0.6s`) before scorching the tile.
- **Wave Cast:**
  - **Baster-Wielding Sous Chefs** (`30 HP`, `150 pts`): Waddle in formation and squirt sizzling broth arcs.
  - **Living Casserole Blobs** (`45 HP`, `200 pts`): Jiggly green-bean-and-fried-onion oozes that split into 2 mini blobs (`15 HP`) on KO.
  - **Aunt Linda's Gelatin Mold** (`70 HP`, `300 pts`): Translucent lime-jello tank (with suspended pineapple chunks) that ricochets off arena walls like a pinball.

### Act 2 — *"TODAY'S EPISODE: FLOAT LIKE A BUTTERBALL!"* (The Macy's Parade Hijack)
- **Arena:** 34th Street asphalt lined with cartoon spectators and velvet ropes. Gusts of confetti sweep across lanes; giant parade-balloon shadows drift overhead before belly-flopping onto telegraphed zones.
- **Wave Cast (adds to Act 1):**
  - **Pilgrim Musketeers** (`40 HP`, `225 pts`): Tall buckle hats; fire 3-way spreads of spinning butter pats from blunderbusses.
  - **Gravy Boats on Wheels** (`50 HP`, `250 pts`): Chrome hot-rod sauciers that rev up (`0.5s` exhaust puff), charge in straight lines, and leave slippery gravy streaks.
  - **Carving Knife Ninjas** (`35 HP`, `275 pts`): Chefs in aprons + headbands; pause with a gleaming *SHING!* glint (`0.45s`) before executing a fast dash-slash.

### Act 3 — *"TODAY'S EPISODE: PARDON MY FRENCH FRIES!"* (The White House Pardon Showdown)
- **Arena:** Presidential Rose Garden & Oval Dining Room—crimson carpet, destructible press podiums, and a rotating golden **Presidential Pardon Seal** at center stage.
- **Waves 1–2:** Elite kitchen-sink mashup (Musketeer firing squads + Knife Ninjas + Gelatin Pinballs + Gravy Boats).

### Climactic Boss: **CHEF GORDON CARVSEY & THE MEGA-ROASTER 9000** (`1,200 HP` | `5,000 pts`)
A fuming, red-faced celebrity chef with a towering toque piloting a walking cast-iron chrome oven mech with oven-mitt boxing fists and a giant red pop-up meat thermometer on its crown.
- **Phase 1 — *"IT'S RAW!!"* (100%–66% HP):** Sweeping oven-door heat arcs, homing Turkey Basters, and cast-iron skillet slams onto glowing target decals.
  - *Banter:* `"YOU CALL THAT A CRISPY SKIN?! GET BACK IN THE OVEN, YOU OVERGROWN PIGEON!"`
- **Phase 2 — *"WHERE'S THE GRAVY SAUCE?!"* (66%–33% HP):** Belly hatch drops Sous Chefs & Gravy Boats while the mech fires a **360° Rotisserie Laser Sweep** (Flutter-Dash through the beam!). Overheating pops his thermometer cap for 2x weak-point crits.
  - *Banter:* `"IT'S DRY! IT'S BLAND! IT'S SHOOTING CORN AT ME!!"`
- **Phase 3 — *"ORDER UP, IDIOT SANDWICH!"* (33%–0% HP):** Cherry-red berserk mode—accordion-squash leaps, raining giant salt/pepper shakers, and rapid-fire speech-bubble roasts.
  - *Banter:* `"MY MICHELIN STARS!! I'M TURNING YOU INTO LEFTOVERS!"`
- **Defeat Gag:** Mech explodes in comic smoke clouds; Carvsey lands curled inside a giant silver platter wearing a parsley sprig with an apple in his mouth (`"Mmph! ...Needs salt."`) as a giant red **"SERVED!"** rubber stamp slams the screen!

---

## 4. Absurd Power-Ups & "Turn the Tables" Mechanics

### Pickup Power-Ups (Dropped from shattered buffet crates & elite chefs)
1. **Stuffing Bombs:** Next 5 shots lob sage-bread grenades that puff into giant fluffy clouds, launching & stunning nearby foes.
2. **Cranberry Gatling:** 8s of rapid-fire, can-ribbed jellied cranberry cylinders that pierce lines with loud cartoon *SCHLURP!* splats.
3. **Gravy Slip-Trap:** Spills a bubbling gravy slick; enemies wipe out with spinning legs and bowl into teammates for domino KOs.
4. **Presidential Pardon Shield:** Orbiting golden parchment seal blocks 3 hits and reflects enemy shots with a brass *"VETOED!"* gavel ring.
5. **Wishbone Boomerang:** Giant glowing wishbone that snaps in two mid-flight, cleaving dual arcs and doubling combo gain for 8s.

### Signature Super Mechanic — **"TURKEY TIME!"** (Turn the Tables Overdrive)
- **Charge:** Dealing hits, chaining combos, and *"CLOSE SHAVE!"* dashes fill the HUD **Oven Timer** (0%–100%). At 100%, a giant pop-up thermometer springs out with a loud **`DING!`**
- **Activation (6s Overdrive):** Screen shifts into golden comic-halftone overdrive with brass big-band swing music! Enemies slow to 50% speed; turkeys surge to 140% speed with flaming tail trails.
- **Serve the Humans:** Dashing into stunned Chefs, Pilgrims, or Ninjas during **TURKEY TIME!** flips a banquet table and **stuffs them straight into spinning roasting pans**, ejecting them off-screen for **`+1,000 "TABLES TURNED!"`** bonus points and confetti bursts!

---

## 5. Single Player & Multiplayer Modes

| Mode | Players | Core Rules & Features |
| :--- | :--- | :--- |
| **Solo Campaign & Score Attack** | 1P | Play Acts 1–3 sequentially, replay any Episode, or unlock **Endless Buffet** survival. Saves 3-letter arcade initials, hero, score, and rank to the SQLite **Feast Leaderboard**. |
| **Couch Coop (Local 2P)** | 2P (1 Mac KB) | Shared single arena, shared **TURKEY TIME!** gauge, and **Gravy-Pot Revive** (a downed turkey hops inside a wobbling pot; partner bumps them for 1.5s to pop them back into battle!). |
| **Online Kitchen Raid (Co-Op)** | 2–4P (WebSockets) | Create or join via hilarious 4-letter room codes (`GRAV`, `YAMS`, `BAST`, `SAGE`, `TART`, `GOBL`). Scales enemy HP dynamically, syncs boss phases, and supports `1–4` quick-emote comic bubbles. |
| **Online Turkey Royale (Versus)** | 2–4P (WebSockets) | 90-second chaotic arena brawl! Score points by knocking rival turkeys & NPC chefs into roasting pans while a shrinking **"BROIL RING"** closes in for sudden-death overtime. |

---

## 6. Saturday Morning Cartoon Presentation Hooks

- **TV Broadcast Intro & Episode Cards:** 2-second CRT channel-click cold open (*"AND NOW... BACK TO TURKEY TIME!"*) followed by full-screen painted title cards for each Act (*"BASTE THIS!"*, *"FLOAT LIKE A BUTTERBALL!"*, *"PARDON MY FRENCH FRIES!"*).
- **Comic Onomatopoeia & Speech Bubbles:** Thick-ink pop-ups (`GOBBLE-POW!`, `SPLAT!`, `VETOED!`, `RAW!!`, `CARVED!`) burst on impacts; snappy 1.5s corner banter portraits trade insults between turkeys and Chef Carvsey without interrupting combat.
- **90s Saturday-Morning Announcer Stingers:** Punchy callouts on streaks, specials, and clear screens (*"UN-BASTABLE!"*, *"STUFFING SENSATION!"*, *"SOMEBODY CALL THE PRESIDENT!"*, *"THAT'S ALL, FOWLS!"*).
- **Combo Rank Ladder** *(4s decay timer; resets on damage unless shielded)*:
  1. `x1` **FOWL** *(1.0x score)*
  2. `x5` **PLUCKY** *(1.25x score)*
  3. `x12` **UNBASTED** *(1.5x score)*
  4. `x25` **PARDONED** *(2.0x score)*
  5. `x40+` **SUPREME GOBBLER** *(3.0x score + rainbow cel aura + trumpet fanfare!)*
- **Unlockable Chaos Modifiers (Post-Clear):** *Big-Head Mode*, *Oops! All Gravy*, and *Turbo Animaniac Speed (1.35x)* for infinite replayability.
