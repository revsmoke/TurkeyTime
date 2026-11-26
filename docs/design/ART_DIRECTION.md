# TURKEY TIME — Art Direction & Rendering Specification

## 1. Authentic Hand-Drawn Cartoon Aesthetic

**Visual North Star:** A lost 1994 Saturday Morning Cartoon special produced by 1990s Warner Bros (*Animaniacs*, *Tiny Toons*), infused with Chuck Jones's razor-sharp silhouette poses and *Cuphead*'s lush hand-painted gouache backgrounds. **Zero sterile vectors, zero 3D plastic, zero glossy AI gradients.** Every frame must feel inked by a master cartoonist on acetate cels laid over painted watercolor board.

### Line Work & 6–8fps "Boiling Line" Rule
- **Primary Ink:** Warm near-black `#1A100C` (never pure `#000000`).
- **Variable Line Weight:** Thick outer silhouettes (`4.5px–5.5px` at 1280×720 virtual resolution), medium structural folds/wings (`2.5px–3px`), crisp inner facial details/feathers (`1.5px–2px`). Round caps & joins (`lineCap = 'round'`, `lineJoin = 'round'`).
- **Authentic Cel Boil:** Step a deterministic PRNG seed at **6fps** for UI/static props and **8fps** (`Math.floor(time * 8)`) for live characters. Perturb quadratic Bézier control points by `±0.9px` to `±1.6px` so outlines breathe like hand-traced ink cels without vibrating erratically.
- **Cel Shading:** Max 2 value steps per shape (flat base fill + 1 hard-edged shadow crescent at 22% `#1B110D` multiply + 1 crisp butter rim highlight `#FFE87C` on upper-left).

### Warm Autumn Gouache Color Palette
| Token | Hex | Role & Usage Ratio |
| :--- | :--- | :--- |
| `--ink-cel` | `#1A100C` | Primary Canvas ink outlines, comic starbursts, hard drop shadows |
| `--ink-espresso` | `#1B110D` | UI borders, contact shadows, dark text, halftone dots |
| `--cream-newsprint` | `#FFF4DC` | Speech bubbles, HUD panels, eye sclera, paper substrate (~25%) |
| `--pumpkin-gold` | `#F4A236` | Primary warm accents, title lettering, autumn leaves, Roast-O-Meter mid (~20%) |
| `--cranberry-punch` | `#C92A3E` | Turkey wattles/snoods, danger alerts, comic impact pops, ribbon banners (~15%) |
| `--sage-leaf` | `#5B8A5B` | Cool counterbalance, apron accents, lawn/garnish tones, safe UI badges (~15%) |
| `--gravy-umber` | `#6B3A24` | Turkey plumage base, wood tables, gravy puddles, warm mid-shadows (~15%) |
| `--butter-highlight` | `#FFE87C` | Rim lights, golden seals, "TURKEY TIME!" glow, victory bursts (~10%) |

**Value Separation Rule:** Backgrounds stay at 55%–75% saturation and mid-value warmth (`rgba(255,244,220,0.12)` atmospheric wash); active characters & projectiles use 90%–100% saturation + `5px` `#1A100C` outer ink + grounded contact shadow so gameplay reads instantaneously at 60fps.

### Typography & Comic Lettering
Load via Google Fonts with zero-FOUT fallback:
- **Display / Titles / Onomatopoeia:** `'Bangers', 'Impact', 'Arial Black', cursive` — uppercase, `letter-spacing: 0.05em`, `-2deg` slight tilt, `3px` `#1A100C` `-webkit-text-stroke`, solid offset shadow `4px 4px 0 #1B110D` (never blurry Gaussian shadows).
- **HUD Labels / Buttons / Banners:** `'Fredoka', 'Trebuchet MS', sans-serif` (weights 600–700) — chunky rounded cartoon legibility for scores, timers, and buttons.
- **Banter / Speech Bubbles / Manual:** `'Patrick Hand', 'Comic Sans MS', cursive` — hand-lettered dialogue inside ink-bordered cream bubbles (`#FFF4DC`).

---

## 2. Hybrid High-End Graphics Strategy

**Core Principle:** Pre-render rich, hand-painted gouache & ink **key art, painted arena backdrops, and expressive character portraits** via `image-generator`, then composite **60fps articulated hand-inked Canvas 2D cel animation** on top.

### Mandatory Cohesive Style Prefix (Prepend to ALL 8 Prompts)
> *"Authentic 1990s Saturday Morning Cartoon hand-drawn ink and watercolor gouache illustration in the style of Chuck Jones Looney Tunes, Animaniacs, and Cuphead background art. Thick expressive hand-inked espresso-black dip-pen outlines (#1A100C) with organic line-weight variation, visible matte watercolor paper grain, dry-brush gouache brushwork, warm autumn palette of pumpkin gold, cranberry red, sage green, gravy umber, and cream newsprint. Flat retro cel-shaded colors, classic animation key-art charm. STRICTLY NO 3D rendering, NO glossy plastic highlights, NO photorealism, NO airbrushed digital-art look, NO text or watermarks unless specified."*

### Exact 8-Asset Generation Manifest (`public/assets/art/`)

| # | Filename | Ratio | Prompt Specification (Append after Style Prefix) |
| :- | :--- | :--- | :--- |
| 1 | `title-splash.png` | `16:9` | Dramatic promotional cartoon splash art: a fearless squad of 4 plump, expressive cartoon rebel turkeys bursting up and flipping an ornate Thanksgiving banquet table skyward—roast platters, cranberry sauce, autumn leaves, and gravy flying dramatically. In the background, a wide-eyed panicked cartoon French chef (tall white toque flying off) and a startled buckled-hat Pilgrim duck for cover. Dynamic diagonal composition, golden autumn sunburst behind them, room in upper-center sky for game title logo. No text. |
| 2 | `arena-dining.png` | `16:9` | Top-down angled 2.5D cartoon game arena backdrop of a cozy suburban Thanksgiving dining room tabletop and kitchen countertop. Wide playable central checkered cream-and-gold woven tablecloth and warm butcher-block area kept clean, flat, and uncluttered for gameplay readability. Framed around the outer 15% border with hand-painted autumn leaf garlands, spilled cranberry bowl, butter dish, brass candlesticks, and wooden chair backs. Warm golden afternoon window light. No characters, no text. |
| 3 | `arena-parade.png` | `16:9` | Top-down angled 2.5D cartoon game arena backdrop of a festive Thanksgiving Day Parade wide city avenue. Clean, uncluttered painted warm-slate asphalt street in the central 70% playable lane with faint painted golden parade guide lines and scattered autumn leaves & confetti. Outer 15% sidewalks lined with red-and-gold striped bunting, painted spectators' ropes, autumn maple trees, and whimsical parade float corners. Crisp daylight gouache painting. No characters, no text. |
| 4 | `arena-pardon.png` | `16:9` | Top-down angled 2.5D cartoon game arena backdrop of a grand Presidential Turkey Pardon ceremonial courtyard and red-carpet banquet lawn. Uncluttered central 70% lush sage-green manicured lawn crossed by a wide cranberry-red royal carpet with an ornate painted golden turkey seal medallion in the center. Outer 15% border framed by white classical marble balustrades, autumn bunting, golden rope stanchions, and fall hedges. No characters, no text. |
| 5 | `portraits-squad.png` | `1:1` | Clean 2×2 comic character portrait sheet on solid cream newsprint (#FFF4DC) divided by thick crisp espresso-ink crossbars into 4 equal square bust portraits of 4 distinct cartoon rebel turkeys: (Top-Left) Heroic bandanna-wearing leader turkey smirking boldly on pumpkin-gold starburst; (Top-Right) Wild-eyed speedster turkey with aviator goggles grinning manic on butter-yellow starburst; (Bottom-Left) Burly brawler turkey with rolled-up oven-mitt boxing gloves scowling fiercely on cranberry starburst; (Bottom-Right) Sassy tech-genius turkey wearing oversized round spectacles holding a whisk on sage-green starburst. Centered faces, bold silhouettes, no text. |
| 6 | `portrait-boss-chef.png` | `1:1` | Expressive cartoon bust portrait of a pompous, furious French Thanksgiving Head Chef villain with an impossibly tall crooked white chef toque, curled twirly mustache, flushed cranberry cheeks, bushy angry eyebrows, and brandishing a gleaming basting brush, framed against a dramatic cranberry-and-gold sunburst on cream newsprint border. Classic Warner Bros villain caricature, no text. |
| 7 | `portrait-boss-pilgrim.png` | `1:1` | Expressive cartoon bust portrait of a comically stern, over-dramatic Pilgrim Banquet Marshal villain with an oversized buckled stovepipe hat, giant white collar, monocle popping off in outrage, and puffed cheeks, framed against a sage-and-pumpkin comic starburst on cream newsprint border. Classic Chuck Jones caricature, no text. |
| 8 | `card-end-backdrop.png` | `16:9` | Classic vintage Saturday Morning Cartoon "That's All Folks" concentric painted warm autumn iris-out backdrop: layered scalloped rings of cranberry red, pumpkin gold, gravy umber, and cream spotlight center, ringed by hand-painted falling autumn oak leaves and whimsical floating turkey feathers along the edges. Clean bright center for victory/defeat text and medals. No text. |

**Asset Integration Safeguard:** Slice `portraits-squad.png` into 4 quadrants inside circular comic medallions (`border-radius: 50%` or Canvas `ctx.arc` clip) with `1.06×` inner scale so any slight grid offset disappears seamlessly.

---

## 3. 60fps Hand-Inked Canvas 2D Cel-Animation Pipeline

All live gameplay entities render on a virtual `1280×720` high-DPI Canvas (`devicePixelRatio` capped at `2` for crisp ink at 60fps).

### Render Layer Order (Back → Front)
1. **Painted Gouache Arena Backdrop** (`drawImage` full bleed + subtle breathing ambient leaf shadows).
2. **Arena Decals Layer:** Persistent fading gravy puddles, cranberry splatters, scorch marks, skid scuffs (drawn flat with `0.85` opacity + thin ink edge).
3. **Grounded Contact Shadows:** Soft elliptical dark multiply shadows (`rgba(27, 17, 13, 0.34)`) directly beneath every character, enemy, and airborne prop. Scale shrinks and softens linearly with jump/bounce `z` height so characters feel physically anchored to the painted floor.
4. **Y-Sorted Articulated Entities:** Turkeys, Chefs, Pilgrims, banquet props sorted by `entity.y` for authentic 2.5D overlap.
5. **Projectiles & Smear Trails:** Basting blasts, stuffing bombs, gravy streams, spinning drumsticks—each with 2–3 frame directional motion smears.
6. **VFX & Comic Onomatopoeia Layer:** Flying feathers, cel-shaded smoke puffs, halftone hit-flashes, hand-drawn jagged starbursts (`"BASTED!"`, `"GOBBLE!"`, `"POW!"`, `"STUFFED!"`, `"NO ROAST!"`).
7. **Optional Broadcast Post-Pass (Toggleable):** Subtle paper-grain pattern overlay (`globalCompositeOperation = 'multiply'`, `alpha: 0.06`), soft warm CRT corner vignette, and ultra-faint 4% scanlines. Defaults **ON**, toggleable in Pause/HUD (`TV FX: ON/OFF`).

### Articulated Multi-Part Vector Rig Specification
Draw every character with a reusable `InkBrush` helper (`strokeWobblyPath(ctx, points, width, boilFrame)`):
- **Rebel Turkeys (7 articulated parts):**
  1. **Tail Fan (Back):** 5–7 overlapping scalloped feather blades painted in alternating `#6B3A24`, `#F4A236`, `#C92A3E`, fanning wide on dash/taunt and drooping when hurt.
  2. **Feet (2×):** Oversized rubber-hose orange cartoon feet cycling in snappy 2-pose figure-8 run arcs with tiny dust puffs on footfall.
  3. **Plump Body:** Pear-shaped cel-shaded torso (`base + shadow crescent + #FFE87C rim`) with character accessory (bandanna / goggles / oven-mitts / spectacles).
  4. **Flapping Wings (2×):** Independent pivot joints; swing opposite the run cycle, point forward when firing, windmill wildly during knockback.
  5. **Neck & Head:** Curved rubber-hose neck pivoting toward aim vector with snappy anticipation bob.
  6. **Wagging Snood & Wattle:** Secondary spring-physics pendulum in cranberry red (`#C92A3E`) lagging 2–3 frames behind every turn, dash, and recoil!
  7. **Expressive Eyes & Beak:** Oversized cream sclera (`#FFF4DC`), big tracking pupils, heavy Chuck Jones eyelids (`smug`, `determined`, `wide-eyed shock`, `X-X dizzy`), snapping beak on fire/gobble.
- **Enemies (Chefs, Pilgrims, Rolling Roasters):** Distinct readable silhouettes—tall bouncing white Chef toques (spring-lagged!), oversized buckled Pilgrim hats, shiny copper basting cannons—using cool slate/white/cranberry accents so they immediately contrast against warm golden-brown turkeys.

### Classical Animation Principles in Code
- **Squash & Stretch:** Preserve volume (`scaleX * scaleY ≈ 1.0`). Dash launch: `(1.32, 0.76)`; landing/impact: `(1.26, 0.78)` springing back via damped harmonic oscillator (`stiffness: 260, damping: 18`).
- **Anticipation & Hitstop:** 3-frame (`50ms`) coiled anticipation before heavy specials; **45ms–70ms hitstop freeze** + 1-frame cream/yellow silhouette flash + `6px` directional screen shake on big hits and boss KOs.
- **Smear Frames:** When angular velocity or dash speed exceeds threshold, draw an elongated tapered translucent crescent smear (`#FFE87C` / `#FFF4DC`) bridging previous and current pose for 2 frames.
- **Halftone Dot Shading:** Pre-generate a `16×16` offscreen Canvas repeating dot pattern (`#1B110D` at `0.18` alpha, rotated `30°`) and apply inside shadow zones of bosses, comic starbursts, and HUD cards for authentic printed-comic depth.

---

## 4. UI/HUD Comic Chrome & Broadcast Packaging

All HUD elements use thick `4px #1A100C` ink borders, `5px 5px 0 #1B110D` hard comic drop shadows, cream newsprint fills (`#FFF4DC`), slight `±1.5deg` hand-placed tilt, and CSS/Canvas 6fps subtle boil animations.

- **Top-Left — Reactive Character Medallion & Roast-O-Meter:**
  - Circular ink-bordered portrait cropped from `portraits-squad.png` (one per active player; P2 mirrors Top-Right in 2P Co-op).
  - **Reactive States:** `idle` (gentle 6fps bob), `hurt` (red flash + shake + temporary dizzy stars overlay for 600ms), `cheer` (golden starburst pulse + bounce on wave clear/combo), `turkeyTime` (flaming butter-gold halo).
  - **Health ("Roast-O-Meter" + Feather Hearts):** 5 chunky ink-outlined **Feather Hearts** (`#C92A3E` plump feathers that pluck & spin away when damaged) paired with a mini brass oven-thermometer needle ticking from *RAW* (Sage `#5B8A5B`) → *CRISPY* (Pumpkin `#F4A236`) → *DONE!* (Cranberry `#C92A3E`).
- **Bottom-Left — "TURKEY TIME!" Steaming Gravy Gauge:**
  - Slanted brass gravy-boat meter filling with sloshing `#6B3A24` / `#F4A236` gravy + rising hand-drawn white steam curls. At 100%, the whole gauge pulses `#FFE87C`, shakes subtly, and flashes **"TURKEY TIME! [SPACE]"** in `Bangers` ink type.
- **Top-Center — Feast Score & Combo Banner:**
  - Ribbon banner showing Wave Title (e.g., *EP. 1: DINING ROOM MUTINY*), Score ticker with spring pop on points, and dynamic comic Combo Badge (`×4 GOBBLE STREAK!`) that scales up with heat.
- **Bottom-Right — Vintage Broadcast Bug (`TTV Ch. 11`):**
  - Translucent retro-TV corner bug: small inked turkey-antenna TV icon + `"TTV Ch. 11"` in `Fredoka` (`opacity: 0.65`) + tiny glowing red `"LIVE"` dot, reinforcing the Saturday Morning broadcast illusion.
- **Episode Title Cards & Boss Banter:**
  - Stage transitions play a 1.6s **Saturday Morning Episode Title Card** (iris-in transition + halftone cream card + hand-lettered episode title). Boss entries slide in a comic speech-bubble split-panel with `portrait-boss-chef.png` / `portrait-boss-pilgrim.png` and snappy 1-line trash talk.


---

## 5. Buildable Canvas 2D & CSS Primitives

### Deterministic Boiling-Line & Contact Shadow Helpers
```ts
// 8fps deterministic cel-boil jitter (stable per vertex + boilTick)
export const boilJitter = (seed: number, boilTick: number, amp = 1.2): number => {
  const n = Math.sin(seed * 127.1 + boilTick * 311.7) * 43758.5453;
  return ((n - Math.floor(n)) * 2 - 1) * amp;
};

// Grounded multiply shadow that shrinks softly with jump height z
export const drawContactShadow = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, z = 0) => {
  const k = Math.max(0.45, 1 - z * 0.008);
  ctx.save();
  ctx.fillStyle = `rgba(27, 17, 13, ${(0.34 * k).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(x, y, r * k, r * 0.42 * k, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};
```

### Comic Chrome CSS Tokens & Viewport Rule
```css
:root {
  --ink-cel: #1A100C; --ink-espresso: #1B110D; --cream-newsprint: #FFF4DC;
  --pumpkin-gold: #F4A236; --cranberry-punch: #C92A3E; --sage-leaf: #5B8A5B;
  --gravy-umber: #6B3A24; --butter-highlight: #FFE87C;
}
.comic-panel {
  background: var(--cream-newsprint);
  border: 4px solid var(--ink-cel);
  border-radius: 14px 18px 15px 16px / 16px 14px 18px 15px; /* organic hand-drawn feel */
  box-shadow: 5px 5px 0 var(--ink-espresso);
}
```
- **Responsive Stage:** Lock game stage to `16:9` (`1280×720` virtual coords) centered inside an Espresso Ink (`#1B110D`) subtle retro-TV bezel so desktop and smaller viewports never distort ink line weights or crop HUD chrome.
