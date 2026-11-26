import {
  ACT_META,
  ARENA_BOUNDS,
  BOSS_QUIPS,
  POWERUP_INFO,
  TURKEY_DEFAULTS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  getComboRank,
} from "./constants";
import {
  addDecal,
  circleOverlap,
  clampToArena,
  distSq,
  emitEvent,
  nextId,
  nextRand,
  randRange,
} from "./physics";
import type {
  EnemyEntity,
  EnemyKind,
  GameState,
  HazardEntity,
  PowerUpEntity,
  PowerUpKind,
  TurkeyEntity,
} from "./types";

const POWERUP_KINDS: readonly PowerUpKind[] = [
  "stuffing_bombs",
  "cranberry_gatling",
  "gravy_trap",
  "pardon_shield",
  "wishbone_boomerang",
];

const ENEMY_STATS: Record<
  EnemyKind,
  { hp: number; radius: number; points: number; cooldown: number }
> = {
  sous_chef: { hp: 30, radius: 24, points: 150, cooldown: 1.5 },
  casserole_blob: { hp: 45, radius: 26, points: 200, cooldown: 1.2 },
  mini_casserole: { hp: 15, radius: 16, points: 75, cooldown: 1.0 },
  gelatin_mold: { hp: 70, radius: 30, points: 300, cooldown: 0.8 },
  pilgrim_musketeer: { hp: 40, radius: 24, points: 225, cooldown: 1.8 },
  gravy_boat: { hp: 50, radius: 26, points: 250, cooldown: 1.4 },
  knife_ninja: { hp: 35, radius: 22, points: 275, cooldown: 1.3 },
  boss_carvsey: { hp: 1200, radius: 58, points: 5000, cooldown: 1.6 },
};

const WAVE_ROSTERS: Record<string, readonly EnemyKind[]> = {
  "1:1": ["sous_chef", "sous_chef", "casserole_blob"],
  "1:2": ["sous_chef", "sous_chef", "casserole_blob", "gelatin_mold"],
  "1:3": ["sous_chef", "sous_chef", "sous_chef", "casserole_blob", "gelatin_mold", "gelatin_mold"],
  "2:1": ["pilgrim_musketeer", "pilgrim_musketeer", "gravy_boat", "sous_chef"],
  "2:2": ["pilgrim_musketeer", "pilgrim_musketeer", "gravy_boat", "knife_ninja", "knife_ninja", "gelatin_mold"],
  "2:3": ["pilgrim_musketeer", "pilgrim_musketeer", "gravy_boat", "gravy_boat", "knife_ninja", "knife_ninja", "casserole_blob"],
  "3:1": ["pilgrim_musketeer", "pilgrim_musketeer", "gravy_boat", "knife_ninja", "knife_ninja", "gelatin_mold"],
  "3:2": ["pilgrim_musketeer", "pilgrim_musketeer", "gravy_boat", "gravy_boat", "knife_ninja", "knife_ninja", "gelatin_mold", "casserole_blob"],
};

export function createEnemy(
  state: GameState,
  kind: EnemyKind,
  x: number,
  y: number,
  hpScale = 1,
): EnemyEntity {
  const base = ENEMY_STATS[kind];
  const maxHp = Math.round(base.hp * hpScale);
  const clamped = clampToArena(x, y, base.radius);
  const angle = nextRand(state) * Math.PI * 2;
  return {
    id: nextId(state, "en"),
    kind,
    x: clamped.x,
    y: clamped.y,
    vx: kind === "gelatin_mold" ? Math.cos(angle) * 215 : 0,
    vy: kind === "gelatin_mold" ? Math.sin(angle) * 215 : 0,
    radius: base.radius,
    hp: maxHp,
    maxHp,
    facing: clamped.x > WORLD_WIDTH / 2 ? -1 : 1,
    state: "chase",
    stateTimer: 0,
    attackCooldown: base.cooldown * randRange(state, 1.15, 1.75),
    targetX: WORLD_WIDTH / 2,
    targetY: WORLD_HEIGHT / 2,
    bobPhase: nextRand(state) * Math.PI * 2,
    squashX: 1,
    squashY: 1,
    hitFlashTimer: 0,
    freezeTimer: 0,
    slipTimer: 0,
    bossPhase: kind === "boss_carvsey" ? 1 : undefined,
    weakPointTimer: kind === "boss_carvsey" ? 0 : undefined,
    laserAngle: kind === "boss_carvsey" ? 0 : undefined,
    points: base.points,
  };
}

function pickSafeSpawnPos(state: GameState): { x: number; y: number } {
  for (let attempt = 0; attempt < 20; attempt++) {
    const edge = Math.floor(nextRand(state) * 4);
    let x = randRange(state, ARENA_BOUNDS.minX + 48, ARENA_BOUNDS.maxX - 48);
    let y = randRange(state, ARENA_BOUNDS.minY + 48, ARENA_BOUNDS.maxY - 48);
    if (edge === 0) y = ARENA_BOUNDS.minY + 48;
    else if (edge === 1) y = ARENA_BOUNDS.maxY - 48;
    else if (edge === 2) x = ARENA_BOUNDS.minX + 48;
    else x = ARENA_BOUNDS.maxX - 48;
    if (!state.players.some((p) => p.alive && distSq(p.x, p.y, x, y) < 360 * 360)) {
      return { x, y };
    }
  }
  return { x: ARENA_BOUNDS.maxX - 60, y: ARENA_BOUNDS.minY + 60 };
}

function spawnSetPieceHazard(state: GameState, kind: HazardEntity["kind"], count: number): void {
  const isPuddle = kind === "gravy_puddle";
  for (let i = 0; i < count; i++) {
    let x = randRange(state, ARENA_BOUNDS.minX + 140, ARENA_BOUNDS.maxX - 140);
    let y = randRange(state, ARENA_BOUNDS.minY + 110, ARENA_BOUNDS.maxY - 110);
    for (let attempt = 0; attempt < 12; attempt++) {
      if (!state.players.some((p) => p.alive && distSq(p.x, p.y, x, y) < 250 * 250)) break;
      x = randRange(state, ARENA_BOUNDS.minX + 140, ARENA_BOUNDS.maxX - 140);
      y = randRange(state, ARENA_BOUNDS.minY + 110, ARENA_BOUNDS.maxY - 110);
    }
    state.hazards.push({
      id: nextId(state, "hz"),
      kind,
      x,
      y,
      radius: isPuddle ? 76 : kind === "parade_balloon" ? 84 : 68,
      life: isPuddle ? 10 : 3.2,
      maxLife: isPuddle ? 10 : 3.2,
      telegraph: isPuddle ? 0 : kind === "parade_balloon" ? 1.15 : 0.85,
      fromPlayer: false,
    });
    if (isPuddle) addDecal(state, "gravy", x, y, 72, 0.55);
  }
}

export function spawnWave(state: GameState): void {
  const playerCount = Math.max(1, state.players.length);
  const endlessScale = state.endless ? 1 + Math.floor(state.elapsed / 75) * 0.25 : 1;
  const mobHpScale = (1 + (playerCount - 1) * 0.25) * endlessScale;
  const bossHpScale = (1 + (playerCount - 1) * 0.45) * endlessScale;

  for (const p of state.players) {
    if (p.alive && !p.downed) {
      p.invulnTimer = Math.max(p.invulnTimer, 1.5);
    }
  }

  if (state.act === 3 && state.wave >= 3) {
    state.enemies.push(createEnemy(state, "boss_carvsey", WORLD_WIDTH / 2, ARENA_BOUNDS.minY + 130, bossHpScale));
    state.banter = { speaker: "chef", name: "CHEF CARVSEY", text: BOSS_QUIPS.phase1, timer: 4.5 };
  } else {
    const roster = WAVE_ROSTERS[`${state.act}:${state.wave}`] ?? WAVE_ROSTERS["1:1"]!;
    for (const kind of roster) {
      const pos = pickSafeSpawnPos(state);
      state.enemies.push(createEnemy(state, kind, pos.x, pos.y, mobHpScale));
    }
    if (state.wave > 1 || state.act >= 3) {
      const hzKind = state.act === 2 || (state.act === 3 && state.wave === 2) ? "parade_balloon" : "frying_pan";
      spawnSetPieceHazard(state, hzKind, state.wave === 2 ? 1 : 2);
    }
  }

  if (state.chaosModifiers.includes("all_gravy")) {
    spawnSetPieceHazard(state, "gravy_puddle", 2);
  }

  if (!state.banter && state.wave === 1) {
    const meta = ACT_META[state.act];
    state.banter = {
      speaker: meta.introSpeaker,
      name: meta.introSpeaker === "chef" ? "CHEF CARVSEY" : "BANQUET MARSHAL",
      text: meta.introQuote,
      timer: 3.2,
    };
  }
}

export function advanceWaveOrAct(state: GameState): void {
  if (state.wave < state.wavesInAct) {
    state.wave += 1;
    spawnWave(state);
    return;
  }
  if (state.act < 3 || state.endless) {
    state.act = state.act < 3 ? ((state.act + 1) as 1 | 2 | 3) : 1;
    state.wave = 1;
    state.wavesInAct = ACT_META[state.act].waves;
    state.phase = "act_intro";
    state.phaseTimer = 1.6;
    const meta = ACT_META[state.act];
    state.banter = {
      speaker: meta.introSpeaker,
      name: meta.introSpeaker === "chef" ? "CHEF CARVSEY" : "BANQUET MARSHAL",
      text: meta.introQuote,
      timer: 3.5,
    };
    emitEvent(state, { type: "act_start", x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 - 120, text: meta.episodeTitle });
    return;
  }
  state.phase = "victory";
  emitEvent(state, { type: "wave_clear", x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2, text: "SERVED!" });
}

export function maybeDropPowerUp(
  state: GameState,
  x: number,
  y: number,
  force = false,
): PowerUpEntity | null {
  const chance = state.chaosModifiers.includes("all_gravy") ? 0.44 : 0.22;
  if (!force && nextRand(state) > chance) return null;

  const kind = POWERUP_KINDS[Math.floor(nextRand(state) * POWERUP_KINDS.length)] ?? "stuffing_bombs";
  const pos = clampToArena(x, y, 28);
  const item: PowerUpEntity = {
    id: nextId(state, "pu"),
    kind,
    x: pos.x,
    y: pos.y,
    life: 14,
    bobPhase: nextRand(state) * Math.PI * 2,
  };
  state.powerUps.push(item);
  return item;
}

export function collectPowerUps(state: GameState, dt: number): void {
  const kept: PowerUpEntity[] = [];
  for (const pu of state.powerUps) {
    pu.life -= dt;
    pu.bobPhase += dt * 5;
    if (pu.life <= 0) continue;

    let picked = false;
    for (const p of state.players) {
      if (!p.alive || p.downed) continue;
      if (!circleOverlap(pu.x, pu.y, 22, p.x, p.y, TURKEY_DEFAULTS.radius)) continue;
      emitEvent(state, {
        type: "pickup",
        x: pu.x,
        y: pu.y,
        text: POWERUP_INFO[pu.kind].label,
        color: POWERUP_INFO[pu.kind].color,
      });
      if (pu.kind === "pardon_shield") {
        p.shieldHits = 3;
      } else if (pu.kind === "gravy_trap") {
        state.hazards.push({
          id: nextId(state, "hz"),
          kind: "gravy_puddle",
          x: p.x,
          y: p.y,
          radius: 90,
          life: 8.0,
          maxLife: 8.0,
          telegraph: 0,
          fromPlayer: true,
        });
        addDecal(state, "gravy", p.x, p.y, 85, 0.65);
      } else {
        p.activePowerUp = pu.kind;
        p.powerUpTimer = pu.kind === "stuffing_bombs" ? 15 : 8;
        p.powerUpAmmo = pu.kind === "stuffing_bombs" ? 5 : 0;
      }
      picked = true;
      break;
    }
    if (!picked) kept.push(pu);
  }
  state.powerUps = kept;
}

export function addScore(
  state: GameState,
  player: TurkeyEntity | undefined,
  basePoints: number,
  x: number,
  y: number,
  popupText?: string,
): number {
  const oldRank = getComboRank(state.combo);
  const wishbone = player?.activePowerUp === "wishbone_boomerang";
  state.combo += wishbone ? 2 : 1;
  if (state.combo > state.maxCombo) state.maxCombo = state.combo;
  state.comboTimer = TURKEY_DEFAULTS.comboDecayTime;

  const newRank = getComboRank(state.combo);
  const awarded = Math.round(basePoints * newRank.mult * (wishbone ? 2 : 1));
  state.score += awarded;
  if (player) player.score += awarded;

  if (newRank.min > oldRank.min) {
    emitEvent(state, {
      type: "combo_up",
      x,
      y,
      text: popupText ?? newRank.label,
      color: newRank.color,
      value: state.combo,
    });
  }
  return awarded;
}

export function addOvenCharge(state: GameState, amount: number, x: number, y: number): void {
  if (state.turkeyTimeTimer > 0) return;
  const prev = state.ovenMeter;
  state.ovenMeter = Math.min(100, state.ovenMeter + amount);
  if (prev < 100 && state.ovenMeter >= 100) {
    emitEvent(state, { type: "turkey_time_ready", x, y, text: "DING! TURKEY TIME!", color: "#FFE87C" });
  }
}

export function damagePlayer(state: GameState, player: TurkeyEntity, attacker?: TurkeyEntity): void {
  if (!player.alive || player.downed || player.invulnTimer > 0) return;
  if (player.shieldHits > 0) {
    player.shieldHits -= 1;
    player.invulnTimer = 0.7;
    emitEvent(state, { type: "veto_reflect", x: player.x, y: player.y, text: "VETOED!" });
    return;
  }

  player.hp = Math.max(0, player.hp - 1);
  player.invulnTimer = 1.35;
  player.hitFlashTimer = 0.25;
  player.squashX = 1.35;
  player.squashY = 0.7;
  state.combo = 0;
  state.comboTimer = 0;
  state.screenShake = Math.max(state.screenShake, 9);
  emitEvent(state, { type: "player_hit", x: player.x, y: player.y, characterId: player.characterId });
  if (attacker && state.mode === "royale") addScore(state, attacker, 250, player.x, player.y, "BRAWL HIT!");
  if (player.hp > 0) return;

  if (state.players.length > 1) {
    player.downed = true;
    player.reviveProgress = 0;
    emitEvent(state, { type: "player_down", x: player.x, y: player.y, text: "IN THE POT!" });
    if (state.mode !== "royale" && state.players.every((p) => p.downed || !p.alive)) {
      state.phase = "gameover";
    }
  } else {
    player.alive = false;
    emitEvent(state, { type: "player_down", x: player.x, y: player.y, text: "ROASTED!" });
    state.phase = "gameover";
  }
}
