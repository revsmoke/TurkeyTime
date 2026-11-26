import { damageEnemy, ejectEnemyInPan, explodeArea, stepEnemies, stepHazards } from "./ai";
import {
  ACT_META,
  ARENA_BOUNDS,
  BOIL_FPS_CHARACTER,
  CHARACTERS,
  FIXED_DT,
  MAX_ACCUMULATOR_DT,
  TURKEY_DEFAULTS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from "./constants";
import {
  circleOverlap,
  clamp,
  clampToArena,
  cloneState,
  createTurkeyPlayer,
  distSq,
  emitEvent,
  findSmartAimAngle,
  firePlayerWeapon,
  nextId,
  normalize,
  normalizePlayerInput,
  updateSquashSpring,
} from "./physics";
import { addOvenCharge, addScore, advanceWaveOrAct, collectPowerUps, damagePlayer, spawnWave } from "./waves";
import type {
  ChaosModifierId,
  GameMode,
  GameState,
  MoveInput,
  PlayerInput,
  ProjectileEntity,
  TurkeyCharacterId,
  TurkeyEntity,
} from "./types";

export interface CreateInitialStateOptions {
  mode?: GameMode;
  characters?: TurkeyCharacterId[];
  names?: string[];
  startAct?: 1 | 2 | 3;
  endless?: boolean;
  chaosModifiers?: ChaosModifierId[];
  seed?: number;
  skipIntro?: boolean;
}

export function createInitialState(opts?: CreateInitialStateOptions): GameState {
  const chars: TurkeyCharacterId[] = opts?.characters?.length ? opts.characters : ["cluck"];
  const act: 1 | 2 | 3 = opts?.startAct ?? 1;
  const skipIntro = opts?.skipIntro ?? opts === undefined;
  const players = chars.map((cid, i) => createTurkeyPlayer(i, cid, opts?.names?.[i], chars.length));

  const state: GameState = {
    tick: 0,
    elapsed: 0,
    boilTick: 0,
    mode: opts?.mode ?? "solo",
    endless: opts?.endless ?? false,
    chaosModifiers: opts?.chaosModifiers ? [...opts.chaosModifiers] : [],
    phase: skipIntro ? "playing" : "act_intro",
    phaseTimer: skipIntro ? 0 : 1.6,
    act,
    wave: 1,
    wavesInAct: ACT_META[act].waves,
    waveClearTimer: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    comboTimer: 0,
    ovenMeter: 0,
    turkeyTimeTimer: 0,
    hitstopTimer: 0,
    screenShake: 0,
    broilRingRadius: 860,
    royaleTimer: 90,
    players,
    turkey: players[0]!,
    enemies: [],
    projectiles: [],
    powerUps: [],
    hazards: [],
    decals: [],
    banter: null,
    events: [],
    nextEntityId: 1,
    rngSeed: (opts?.seed ?? 19941124) >>> 0,
  };

  if (skipIntro) {
    spawnWave(state);
  } else {
    const meta = ACT_META[act];
    state.banter = {
      speaker: meta.introSpeaker,
      name: meta.introSpeaker === "chef" ? "CHEF CARVSEY" : "BANQUET MARSHAL",
      text: meta.introQuote,
      timer: 3.2,
    };
    emitEvent(state, { type: "act_start", x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 - 120, text: meta.episodeTitle });
  }
  return state;
}

function isInputMap(input: PlayerInput | MoveInput | Record<string, PlayerInput>): input is Record<string, PlayerInput> {
  return !("dx" in input);
}

function triggerFury(state: GameState, player: TurkeyEntity): void {
  const profile = CHARACTERS[player.characterId];
  player.furyCooldown = TURKEY_DEFAULTS.furyCooldown;
  player.cheerTimer = 0.45;
  emitEvent(state, { type: "fury", x: player.x, y: player.y, text: profile.furyName.toUpperCase(), characterId: player.characterId });

  if (player.characterId === "cluck") {
    for (let i = 0; i < 5; i++) {
      const dist = 110 + i * 80;
      const pos = clampToArena(player.x + Math.cos(player.aimAngle) * dist, player.y + Math.sin(player.aimAngle) * dist, 24);
      const flight = 0.35 + i * 0.1;
      state.projectiles.push({
        id: nextId(state, "pp"), ownerId: player.id, fromPlayer: true, kind: "cranberry_mortar",
        x: player.x, y: player.y, vx: (pos.x - player.x) / flight, vy: (pos.y - player.y) / flight,
        radius: 16, damage: 45 * profile.damageMult, life: flight, maxLife: flight,
        pierce: 0, bounces: 0, rotation: player.aimAngle, targetX: pos.x, targetY: pos.y,
      });
    }
  } else if (player.characterId === "tina") {
    player.furyActiveTimer = 2.0;
    player.invulnTimer = Math.max(player.invulnTimer, 2.0);
  } else if (player.characterId === "baron") {
    state.hazards.push({
      id: nextId(state, "hz"), kind: "table_wave",
      x: player.x + Math.cos(player.aimAngle) * 40, y: player.y + Math.sin(player.aimAngle) * 40,
      vx: Math.cos(player.aimAngle) * 420, vy: Math.sin(player.aimAngle) * 420,
      radius: 64, life: 1.4, maxLife: 1.4, telegraph: 0, fromPlayer: true, angle: player.aimAngle,
    });
  } else {
    for (const enemy of state.enemies) {
      if (enemy.state === "pan_ejected") continue;
      enemy.freezeTimer = Math.max(enemy.freezeTimer, 3.5);
      damageEnemy(state, enemy, 15 * profile.damageMult, player);
    }
  }
}

function stepProjectiles(state: GameState, dt: number): void {
  const kept: ProjectileEntity[] = [];
  for (const proj of state.projectiles) {
    proj.life -= dt;
    proj.rotation += dt * 10;
    const owner = state.players.find((p) => p.id === proj.ownerId);

    if ((proj.kind === "drumstick_boomerang" || proj.kind === "wishbone_blade") && proj.life < proj.maxLife * 0.55 && owner) {
      proj.returning = true;
      const back = normalize(owner.x - proj.x, owner.y - proj.y);
      proj.vx = back.x * 580;
      proj.vy = back.y * 580;
    } else if (proj.kind === "homing_baster" && !proj.fromPlayer) {
      const target = state.players.find((p) => p.alive && !p.downed);
      if (target) {
        const dir = normalize(target.x - proj.x, target.y - proj.y);
        proj.vx += (dir.x * 240 - proj.vx) * Math.min(1, dt * 3);
        proj.vy += (dir.y * 240 - proj.vy) * Math.min(1, dt * 3);
      }
    }

    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    if (proj.bounces > 0) {
      if (proj.x < ARENA_BOUNDS.minX || proj.x > ARENA_BOUNDS.maxX) { proj.vx = -proj.vx; proj.bounces -= 1; }
      if (proj.y < ARENA_BOUNDS.minY || proj.y > ARENA_BOUNDS.maxY) { proj.vy = -proj.vy; proj.bounces -= 1; }
    }

    if (proj.life <= 0) {
      if (proj.kind === "cranberry_mortar") explodeArea(state, proj.x, proj.y, 85, proj.damage, owner, false, "cranberry");
      else if (proj.kind === "stuffing_grenade") explodeArea(state, proj.x, proj.y, 95, proj.damage, owner, true);
      else if (proj.kind === "yam_shell") explodeArea(state, proj.x, proj.y, 75, proj.damage * 0.65, owner);
      continue;
    }
    if (proj.kind === "cranberry_mortar") { kept.push(proj); continue; }

    let consumed = false;
    if (proj.fromPlayer) {
      for (const enemy of [...state.enemies]) {
        if (enemy.hp <= 0 || enemy.state === "pan_ejected") continue;
        if (!circleOverlap(proj.x, proj.y, proj.radius, enemy.x, enemy.y, enemy.radius)) continue;
        const push = normalize(proj.vx, proj.vy);
        damageEnemy(state, enemy, proj.damage, owner, push.x * 140, push.y * 140);
        if (proj.kind === "popcorn_burst" || proj.kind === "yam_shell") explodeArea(state, proj.x, proj.y, 76, proj.damage * 0.6, owner);
        else if (proj.kind === "stuffing_grenade") explodeArea(state, proj.x, proj.y, 95, proj.damage, owner, true);
        if (proj.pierce > 0) proj.pierce -= 1;
        else { consumed = true; break; }
      }
      if (!consumed && state.mode === "royale") {
        for (const rival of state.players) {
          if (rival.id === proj.ownerId || !rival.alive || rival.downed) continue;
          if (!circleOverlap(proj.x, proj.y, proj.radius, rival.x, rival.y, TURKEY_DEFAULTS.radius)) continue;
          const push = normalize(proj.vx, proj.vy);
          const moved = clampToArena(rival.x + push.x * 28, rival.y + push.y * 28);
          rival.x = moved.x; rival.y = moved.y;
          damagePlayer(state, rival, owner);
          consumed = true;
          break;
        }
      }
    } else {
      for (const p of state.players) {
        if (!p.alive || p.downed) continue;
        if (p.dashTimer > 0) {
          const grazed = proj.grazedBy ?? (proj.grazedBy = []);
          if (!grazed.includes(p.id) && circleOverlap(proj.x, proj.y, proj.radius, p.x, p.y, TURKEY_DEFAULTS.grazeRadius)) {
            grazed.push(p.id);
            addOvenCharge(state, 15, p.x, p.y);
            addScore(state, p, 100, p.x, p.y, "CLOSE SHAVE!");
            emitEvent(state, { type: "close_shave", x: p.x, y: p.y, text: "CLOSE SHAVE!" });
          }
          continue;
        }
        if (!circleOverlap(proj.x, proj.y, proj.radius, p.x, p.y, TURKEY_DEFAULTS.radius)) continue;
        if (p.shieldHits > 0) {
          p.shieldHits -= 1;
          proj.fromPlayer = true;
          proj.ownerId = p.id;
          proj.vx = -proj.vx * 1.3;
          proj.vy = -proj.vy * 1.3;
          proj.damage = 35;
          proj.life = Math.max(proj.life, 2.0);
          emitEvent(state, { type: "veto_reflect", x: p.x, y: p.y, text: "VETOED!" });
        } else {
          damagePlayer(state, p);
          consumed = true;
        }
        break;
      }
    }
    const inBounds = proj.x >= ARENA_BOUNDS.minX - 60 && proj.x <= ARENA_BOUNDS.maxX + 60 && proj.y >= ARENA_BOUNDS.minY - 60 && proj.y <= ARENA_BOUNDS.maxY + 60;
    if (!consumed && inBounds) kept.push(proj);
  }
  state.projectiles = kept;
}

export function stepWorld(
  state: GameState,
  inputs: PlayerInput | MoveInput | Record<string, PlayerInput>,
  dt = FIXED_DT,
): GameState {
  const safeDt = clamp(dt, 0, MAX_ACCUMULATOR_DT);
  const next = cloneState(state);
  const simDt = safeDt * (next.chaosModifiers.includes("turbo_animaniac") ? 1.3 : 1.0);

  next.tick += 1;
  next.elapsed += safeDt;
  next.boilTick = Math.floor(next.elapsed * BOIL_FPS_CHARACTER + 1e-9);
  if (next.screenShake > 0) next.screenShake = Math.max(0, next.screenShake - safeDt * 28);
  if (next.banter && (next.banter.timer -= safeDt) <= 0) next.banter = null;

  if (next.hitstopTimer > 0) {
    next.hitstopTimer = Math.max(0, next.hitstopTimer - safeDt);
    next.turkey = next.players[0]!;
    return next;
  }
  if (next.phase === "act_intro") {
    if ((next.phaseTimer -= safeDt) <= 0) { next.phase = "playing"; spawnWave(next); }
    next.turkey = next.players[0]!;
    return next;
  }
  if (next.phase !== "playing") {
    next.turkey = next.players[0]!;
    return next;
  }

  if (next.turkeyTimeTimer > 0) next.turkeyTimeTimer = Math.max(0, next.turkeyTimeTimer - simDt);
  if (next.comboTimer > 0 && (next.comboTimer = Math.max(0, next.comboTimer - simDt)) <= 0) next.combo = 0;

  collectPowerUps(next, simDt);

  for (let i = 0; i < next.players.length; i++) {
    const p = next.players[i]!;
    const inp = normalizePlayerInput(isInputMap(inputs) ? inputs[p.id] : i === 0 ? inputs : undefined);
    const profile = CHARACTERS[p.characterId];
    p.invulnTimer = Math.max(0, p.invulnTimer - simDt);
    p.dashCooldown = Math.max(0, p.dashCooldown - simDt);
    p.fireCooldown = Math.max(0, p.fireCooldown - simDt);
    p.furyCooldown = Math.max(0, p.furyCooldown - simDt);
    p.hitFlashTimer = Math.max(0, p.hitFlashTimer - simDt);
    p.cheerTimer = Math.max(0, p.cheerTimer - simDt);
    if (p.powerUpTimer > 0 && (p.powerUpTimer = Math.max(0, p.powerUpTimer - simDt)) <= 0) p.activePowerUp = null;
    if (!p.alive) continue;

    if (p.downed) {
      const helperNear = next.players.some((o) => o.id !== p.id && o.alive && !o.downed && distSq(p.x, p.y, o.x, o.y) <= 55 * 55);
      if (next.mode === "royale" || helperNear) {
        if ((p.reviveProgress += simDt) >= 1.5) {
          p.downed = false; p.hp = 2; p.reviveProgress = 0; p.invulnTimer = 1.5;
          emitEvent(next, { type: "player_revive", x: p.x, y: p.y, text: "RE-BASTED!" });
        }
      } else {
        p.reviveProgress = Math.max(0, p.reviveProgress - simDt * 0.4);
      }
      continue;
    }

    if (inp.turkeyTime && next.ovenMeter >= 100 && next.turkeyTimeTimer <= 0) {
      next.ovenMeter = 0;
      next.turkeyTimeTimer = TURKEY_DEFAULTS.turkeyTimeDuration;
      next.screenShake = Math.max(next.screenShake, 12);
      for (const pl of next.players) if (pl.alive) pl.cheerTimer = 0.6;
      emitEvent(next, { type: "turkey_time_start", x: p.x, y: p.y, text: "TURKEY TIME!" });
    }

    const move = normalize(inp.dx, inp.dy);
    const normDx = move.mag > 1 ? move.x : inp.dx;
    const normDy = move.mag > 1 ? move.y : inp.dy;
    p.isMoving = move.mag > 0.01;

    if (inp.dash && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      p.dashTimer = TURKEY_DEFAULTS.dashDuration;
      p.invulnTimer = Math.max(p.invulnTimer, TURKEY_DEFAULTS.dashDuration);
      p.dashCooldown = profile.dashCooldown;
      p.dashDirX = p.isMoving ? move.x : p.facing;
      p.dashDirY = p.isMoving ? move.y : 0;
      p.squashX = 1.35; p.squashY = 0.72;
      emitEvent(next, { type: "dash", x: p.x, y: p.y, characterId: p.characterId });
    }

    const ttBoost = next.turkeyTimeTimer > 0 ? 1.4 : 1.0;
    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - simDt);
      p.vx = p.dashDirX * TURKEY_DEFAULTS.dashSpeed * ttBoost;
      p.vy = p.dashDirY * TURKEY_DEFAULTS.dashSpeed * ttBoost;
    } else {
      const spd = TURKEY_DEFAULTS.speed * profile.speedMult * ttBoost;
      p.vx = normDx * spd;
      p.vy = normDy * spd;
    }

    const pos = clampToArena(p.x + p.vx * simDt, p.y + p.vy * simDt);
    p.x = pos.x; p.y = pos.y;
    if (Math.abs(normDx) > 0.05) p.facing = normDx > 0 ? 1 : -1;

    p.bobPhase += (p.isMoving ? TURKEY_DEFAULTS.runBobRate : TURKEY_DEFAULTS.idleBobRate) * simDt;
    p.bounceZ = Math.abs(Math.sin(p.bobPhase)) * (p.isMoving ? TURKEY_DEFAULTS.runBounceHeight : TURKEY_DEFAULTS.idleBounceHeight);
    updateSquashSpring(p, simDt);
    p.snoodVel += (((-normDx * 0.45 + Math.sin(p.bobPhase) * 0.12) - p.snoodAngle) * 140 - p.snoodVel * 12) * simDt;
    p.snoodAngle = clamp(p.snoodAngle + p.snoodVel * simDt, -0.85, 0.85);

    const fallbackAng = p.isMoving ? Math.atan2(normDy, normDx) : p.facing === 1 ? 0 : Math.PI;
    p.aimAngle = findSmartAimAngle(p, next.enemies, fallbackAng, inp);
    if (inp.fire && p.fireCooldown <= 0) firePlayerWeapon(next, p);
    if (inp.fury && p.furyCooldown <= 0) triggerFury(next, p);

    if (p.furyActiveTimer > 0 && p.characterId === "tina") {
      p.furyActiveTimer = Math.max(0, p.furyActiveTimer - simDt);
      for (const enemy of [...next.enemies]) {
        if (enemy.state === "pan_ejected" || distSq(p.x, p.y, enemy.x, enemy.y) >= 210 * 210) continue;
        const pull = normalize(p.x - enemy.x, p.y - enemy.y);
        if (p.furyActiveTimer <= 0) damageEnemy(next, enemy, 30 * profile.damageMult, p, -pull.x * 380, -pull.y * 380);
        else { enemy.x += pull.x * 160 * simDt; enemy.y += pull.y * 160 * simDt; damageEnemy(next, enemy, 40 * profile.damageMult * simDt, p); }
      }
    }
  }

  stepProjectiles(next, simDt);
  stepHazards(next, simDt);
  stepEnemies(next, simDt);

  for (const p of next.players) {
    if (!p.alive || p.downed) continue;
    for (const enemy of [...next.enemies]) {
      if (enemy.hp <= 0 || enemy.state === "pan_ejected") continue;
      if (!circleOverlap(p.x, p.y, TURKEY_DEFAULTS.radius + (next.turkeyTimeTimer > 0 ? 12 : 0), enemy.x, enemy.y, enemy.radius)) continue;
      if (next.turkeyTimeTimer > 0) {
        if (enemy.kind === "boss_carvsey") {
          if (enemy.hitFlashTimer <= 0) {
            damageEnemy(next, enemy, 140, p);
            enemy.hitFlashTimer = 0.45;
            emitEvent(next, { type: "tables_turned", x: enemy.x, y: enemy.y, text: "TABLES TURNED!" });
          }
        } else ejectEnemyInPan(next, enemy, p);
      } else damagePlayer(next, p);
    }
  }

  if (next.mode === "local2p") {
    const alive = next.players.filter((p) => p.alive || p.downed);
    if (alive.length > 1) {
      const mx = alive.reduce((s, p) => s + p.x, 0) / alive.length;
      const my = alive.reduce((s, p) => s + p.y, 0) / alive.length;
      for (const p of alive) {
        p.x = clamp(p.x, Math.max(ARENA_BOUNDS.minX, mx - 560), Math.min(ARENA_BOUNDS.maxX, mx + 560));
        p.y = clamp(p.y, Math.max(ARENA_BOUNDS.minY, my - 290), Math.min(ARENA_BOUNDS.maxY, my + 290));
      }
    }
  }

  if (next.mode === "royale") {
    next.royaleTimer = Math.max(0, next.royaleTimer - simDt);
    next.broilRingRadius = 180 + (680 * next.royaleTimer) / 90;
    for (const p of next.players) {
      if (p.alive && !p.downed && distSq(p.x, p.y, WORLD_WIDTH / 2, WORLD_HEIGHT / 2) > next.broilRingRadius * next.broilRingRadius) {
        damagePlayer(next, p);
      }
    }
    if (next.royaleTimer <= 0) next.phase = "victory";
  } else if (next.enemies.length === 0) {
    if (next.waveClearTimer <= 0) {
      next.waveClearTimer = 1.2;
      emitEvent(next, { type: "wave_clear", x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 - 60, text: "WAVE CLEARED!" });
    } else if ((next.waveClearTimer -= simDt) <= 0) {
      advanceWaveOrAct(next);
    }
  }

  next.turkey = next.players[0]!;
  return next;
}
