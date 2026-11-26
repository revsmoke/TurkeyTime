import { ARENA_BOUNDS, BOSS_QUIPS, TURKEY_DEFAULTS } from "./constants";
import {
  addDecal,
  circleOverlap,
  clampToArena,
  distSq,
  emitEvent,
  nextId,
  nextRand,
  normalize,
  randRange,
  updateSquashSpring,
} from "./physics";
import { addOvenCharge, addScore, createEnemy, damagePlayer, maybeDropPowerUp } from "./waves";
import type { EnemyEntity, GameState, ProjectileKind, TurkeyEntity } from "./types";

function findNearestPlayer(state: GameState, x: number, y: number): TurkeyEntity | null {
  let best: TurkeyEntity | null = null;
  let bestD2 = Number.POSITIVE_INFINITY;
  for (const p of state.players) {
    if (!p.alive || p.downed) continue;
    const d2 = distSq(x, y, p.x, p.y);
    if (d2 < bestD2) {
      bestD2 = d2;
      best = p;
    }
  }
  return best;
}

function fireEnemyShot(
  state: GameState,
  enemy: EnemyEntity,
  kind: ProjectileKind,
  angle: number,
  speed: number,
  radius: number,
  life = 3.0,
): void {
  state.projectiles.push({
    id: nextId(state, "ep"), ownerId: enemy.id, fromPlayer: false, kind,
    x: enemy.x + Math.cos(angle) * enemy.radius * 0.6, y: enemy.y + Math.sin(angle) * enemy.radius * 0.6,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    radius, damage: 1, life, maxLife: life, pierce: 0, bounces: 0, rotation: angle, grazedBy: [],
  });
}

export function damageEnemy(
  state: GameState,
  enemy: EnemyEntity,
  rawDamage: number,
  attacker?: TurkeyEntity,
  knockX = 0,
  knockY = 0,
): boolean {
  if (enemy.hp <= 0 || enemy.state === "pan_ejected") return false;
  const isCrit = enemy.kind === "boss_carvsey" && (enemy.weakPointTimer ?? 0) > 0;
  const dmg = isCrit ? rawDamage * 2 : rawDamage;
  enemy.hp -= dmg;
  enemy.hitFlashTimer = 0.14;
  enemy.squashX = 1.28;
  enemy.squashY = 0.76;
  if (enemy.kind !== "boss_carvsey") {
    enemy.vx += knockX;
    enemy.vy += knockY;
  }
  addOvenCharge(state, 3, enemy.x, enemy.y);
  emitEvent(state, { type: "enemy_hit", x: enemy.x, y: enemy.y, text: isCrit ? "CRIT!!" : undefined, value: Math.round(dmg) });
  if (enemy.hp > 0) return false;

  addScore(state, attacker, enemy.points, enemy.x, enemy.y);
  addOvenCharge(state, 8, enemy.x, enemy.y);
  if (enemy.kind === "casserole_blob") {
    state.enemies.push(createEnemy(state, "mini_casserole", enemy.x - 22, enemy.y));
    state.enemies.push(createEnemy(state, "mini_casserole", enemy.x + 22, enemy.y));
  }
  if (enemy.kind === "boss_carvsey") {
    state.banter = { speaker: "chef", name: "CHEF CARVSEY", text: BOSS_QUIPS.defeat, timer: 5.0 };
    state.hitstopTimer = 0.08;
    state.screenShake = Math.max(state.screenShake, 18);
    addDecal(state, "confetti", enemy.x, enemy.y, 90, 0.9);
    emitEvent(state, { type: "boss_ko", x: enemy.x, y: enemy.y, text: "SERVED!" });
  } else {
    state.hitstopTimer = Math.max(state.hitstopTimer, 0.035);
    state.screenShake = Math.max(state.screenShake, 5);
    emitEvent(state, { type: "enemy_ko", x: enemy.x, y: enemy.y, text: "CARVED!" });
    maybeDropPowerUp(state, enemy.x, enemy.y);
  }
  state.enemies = state.enemies.filter((e) => e.id !== enemy.id);
  return true;
}

export function explodeArea(
  state: GameState,
  x: number,
  y: number,
  radius: number,
  damage: number,
  attacker: TurkeyEntity | undefined,
  stun = false,
  decalKind: "cranberry" | "scorch" = "scorch",
): void {
  addDecal(state, decalKind, x, y, radius * 0.7, 0.7);
  emitEvent(state, { type: "splat", x, y });
  for (const enemy of [...state.enemies]) {
    if (enemy.hp <= 0 || enemy.state === "pan_ejected") continue;
    if (!circleOverlap(x, y, radius, enemy.x, enemy.y, enemy.radius)) continue;
    const push = normalize(enemy.x - x, enemy.y - y);
    if (stun && enemy.kind !== "boss_carvsey") {
      enemy.state = "stunned";
      enemy.stateTimer = 1.2;
    }
    damageEnemy(state, enemy, damage, attacker, push.x * 220, push.y * 220);
  }
}

export function ejectEnemyInPan(state: GameState, enemy: EnemyEntity, attacker?: TurkeyEntity): void {
  if (enemy.state === "pan_ejected" || enemy.kind === "boss_carvsey") return;
  const dir = attacker ? normalize(enemy.x - attacker.x, enemy.y - attacker.y) : { x: 1, y: -0.4, mag: 1 };
  enemy.state = "pan_ejected";
  enemy.stateTimer = 0.8;
  enemy.vx = (dir.mag > 0.01 ? dir.x : 1) * 680;
  enemy.vy = (dir.mag > 0.01 ? dir.y : -0.4) * 680;
  enemy.squashX = 1.4;
  enemy.squashY = 0.65;
  addScore(state, attacker, 1000, enemy.x, enemy.y, "TABLES TURNED!");
  addDecal(state, "confetti", enemy.x, enemy.y, 44, 0.85);
  state.hitstopTimer = Math.max(state.hitstopTimer, 0.045);
  state.screenShake = Math.max(state.screenShake, 10);
  emitEvent(state, { type: "tables_turned", x: enemy.x, y: enemy.y, text: "+1000 TABLES TURNED!", color: "#FFE87C" });
}

function stepBossCarvsey(state: GameState, boss: EnemyEntity, target: TurkeyEntity | null, dt: number): void {
  const ratio = boss.hp / Math.max(1, boss.maxHp);
  if (boss.weakPointTimer && boss.weakPointTimer > 0) boss.weakPointTimer = Math.max(0, boss.weakPointTimer - dt);

  if (ratio <= 0.66 && (boss.bossPhase ?? 1) === 1) {
    boss.bossPhase = 2;
    boss.weakPointTimer = 4.0;
    boss.attackCooldown = 1.0;
    state.banter = { speaker: "chef", name: "CHEF CARVSEY", text: BOSS_QUIPS.phase2, timer: 4.5 };
    emitEvent(state, { type: "boss_phase", x: boss.x, y: boss.y, text: "PHASE 2: WHERE'S THE GRAVY?!" });
    state.enemies.push(createEnemy(state, "sous_chef", boss.x - 110, boss.y + 70));
    state.enemies.push(createEnemy(state, "gravy_boat", boss.x + 110, boss.y + 70));
    state.hazards.push({ id: nextId(state, "hz"), kind: "rotisserie_laser", x: boss.x, y: boss.y, radius: 360, life: 5.5, maxLife: 5.5, telegraph: 0.7, fromPlayer: false, angle: 0 });
  } else if (ratio <= 0.33 && (boss.bossPhase ?? 1) < 3) {
    boss.bossPhase = 3;
    boss.weakPointTimer = 3.0;
    boss.attackCooldown = 0.25;
    state.banter = { speaker: "chef", name: "CHEF CARVSEY", text: BOSS_QUIPS.phase3, timer: 4.5 };
    emitEvent(state, { type: "boss_phase", x: boss.x, y: boss.y, text: "PHASE 3: ORDER UP!!" });
  }

  const phase = boss.bossPhase ?? 1;
  boss.laserAngle = ((boss.laserAngle ?? 0) + dt * (phase === 2 ? 1.2 : 1.7)) % (Math.PI * 2);
  if (target) {
    const toTarget = normalize(target.x - boss.x, target.y - boss.y);
    boss.facing = target.x >= boss.x ? 1 : -1;
    const speed = phase === 3 ? 135 : 75;
    boss.vx = toTarget.mag > 160 ? toTarget.x * speed : boss.vx * 0.85;
    boss.vy = toTarget.mag > 160 ? toTarget.y * speed : boss.vy * 0.85;
  }
  const pos = clampToArena(boss.x + boss.vx * dt, boss.y + boss.vy * dt, boss.radius);
  boss.x = pos.x;
  boss.y = pos.y;

  for (const h of state.hazards) {
    if (h.kind === "rotisserie_laser") {
      h.x = boss.x;
      h.y = boss.y;
      h.angle = boss.laserAngle;
    }
  }

  boss.attackCooldown -= dt;
  if (boss.attackCooldown > 0 || !target) return;
  const aim = Math.atan2(target.y - boss.y, target.x - boss.x);

  if (phase === 1) {
    for (let i = -2; i <= 2; i++) fireEnemyShot(state, boss, "chef_flame", aim + i * 0.2, 290, 12, 2.6);
    fireEnemyShot(state, boss, "homing_baster", aim, 220, 13, 3.8);
    state.hazards.push({ id: nextId(state, "hz"), kind: "frying_pan", x: target.x, y: target.y, radius: 72, life: 2.2, maxLife: 2.2, telegraph: 0.65, fromPlayer: false });
    boss.attackCooldown = 2.1;
  } else if (phase === 2) {
    for (let i = -2; i <= 2; i++) fireEnemyShot(state, boss, "chef_flame", aim + i * 0.24, 310, 12, 2.6);
    if ((boss.weakPointTimer ?? 0) <= 0 && nextRand(state) < 0.45) boss.weakPointTimer = 4.0;
    if (!state.hazards.some((h) => h.kind === "rotisserie_laser")) {
      state.hazards.push({ id: nextId(state, "hz"), kind: "rotisserie_laser", x: boss.x, y: boss.y, radius: 360, life: 5.0, maxLife: 5.0, telegraph: 0.65, fromPlayer: false, angle: boss.laserAngle });
    }
    boss.attackCooldown = 1.75;
  } else {
    const leap = normalize(target.x - boss.x, target.y - boss.y);
    boss.vx = leap.x * 360;
    boss.vy = leap.y * 360;
    boss.squashX = 1.35;
    boss.squashY = 0.7;
    for (let i = 0; i < 4; i++) {
      state.projectiles.push({
        id: nextId(state, "ep"), ownerId: boss.id, fromPlayer: false, kind: "salt_shaker",
        x: randRange(state, ARENA_BOUNDS.minX + 60, ARENA_BOUNDS.maxX - 60), y: ARENA_BOUNDS.minY + 12,
        vx: randRange(state, -40, 40), vy: 290, radius: 15, damage: 1, life: 2.5, maxLife: 2.5,
        pierce: 0, bounces: 0, rotation: 0, grazedBy: [],
      });
    }
    boss.attackCooldown = 1.3;
  }
}

export function stepEnemies(state: GameState, dt: number): void {
  const aiDt = state.turkeyTimeTimer > 0 ? dt * 0.5 : dt;
  const toRemove = new Set<string>();

  for (const enemy of [...state.enemies]) {
    if (enemy.hp <= 0 && enemy.state !== "pan_ejected") continue;
    if (enemy.hitFlashTimer > 0) enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
    updateSquashSpring(enemy, dt);

    if (enemy.state === "pan_ejected") {
      enemy.x += enemy.vx * dt;
      enemy.y += enemy.vy * dt;
      enemy.bobPhase += dt * 26;
      enemy.stateTimer -= dt;
      if (enemy.stateTimer <= 0) toRemove.add(enemy.id);
      continue;
    }
    if (enemy.freezeTimer > 0) {
      enemy.freezeTimer = Math.max(0, enemy.freezeTimer - dt);
      continue;
    }
    if (enemy.slipTimer > 0) {
      enemy.slipTimer = Math.max(0, enemy.slipTimer - dt);
      enemy.bobPhase += dt * 22;
      const pos = clampToArena(enemy.x + enemy.vx * aiDt, enemy.y + enemy.vy * aiDt, enemy.radius);
      enemy.x = pos.x;
      enemy.y = pos.y;
      enemy.vx *= 0.96;
      enemy.vy *= 0.96;
      for (const other of state.enemies) {
        if (other.id === enemy.id || other.hp <= 0 || other.state === "pan_ejected") continue;
        if (!circleOverlap(enemy.x, enemy.y, enemy.radius + 6, other.x, other.y, other.radius)) continue;
        const push = normalize(other.x - enemy.x, other.y - enemy.y);
        other.slipTimer = Math.max(other.slipTimer, 0.55);
        damageEnemy(state, other, 25, undefined, push.x * 220, push.y * 220);
        enemy.slipTimer = 0;
        break;
      }
      continue;
    }

    enemy.bobPhase += aiDt * 7.5;
    const target = findNearestPlayer(state, enemy.x, enemy.y);
    if (enemy.kind === "boss_carvsey") {
      stepBossCarvsey(state, enemy, target, aiDt);
      continue;
    }
    if (enemy.kind === "gelatin_mold") {
      if (Math.hypot(enemy.vx, enemy.vy) < 120) {
        enemy.vx = 215;
        enemy.vy = 160;
      }
      const nx = enemy.x + enemy.vx * aiDt;
      const ny = enemy.y + enemy.vy * aiDt;
      if (nx < ARENA_BOUNDS.minX + enemy.radius || nx > ARENA_BOUNDS.maxX - enemy.radius) {
        enemy.vx = -enemy.vx;
        enemy.squashX = 0.72;
        enemy.squashY = 1.32;
      }
      if (ny < ARENA_BOUNDS.minY + enemy.radius || ny > ARENA_BOUNDS.maxY - enemy.radius) {
        enemy.vy = -enemy.vy;
        enemy.squashX = 1.32;
        enemy.squashY = 0.72;
      }
      const c = clampToArena(nx, ny, enemy.radius);
      enemy.x = c.x;
      enemy.y = c.y;
      enemy.facing = enemy.vx >= 0 ? 1 : -1;
      continue;
    }

    if (!target) continue;
    const toTarget = normalize(target.x - enemy.x, target.y - enemy.y);
    enemy.facing = target.x >= enemy.x ? 1 : -1;

    if (enemy.state === "telegraph") {
      enemy.vx *= 0.8;
      enemy.vy *= 0.8;
      enemy.stateTimer -= aiDt;
      if (enemy.stateTimer <= 0) {
        const aim = Math.atan2(enemy.targetY - enemy.y, enemy.targetX - enemy.x);
        if (enemy.kind === "sous_chef") {
          fireEnemyShot(state, enemy, "broth_glob", aim, 270, 10);
          enemy.state = "chase";
          enemy.attackCooldown = 2.2;
        } else if (enemy.kind === "pilgrim_musketeer") {
          for (const offset of [-0.28, 0, 0.28]) fireEnemyShot(state, enemy, "butter_pat", aim + offset, 290, 10);
          enemy.state = "chase";
          enemy.attackCooldown = 2.5;
        } else {
          enemy.state = "charge";
          enemy.stateTimer = enemy.kind === "gravy_boat" ? 0.75 : 0.35;
          const spd = enemy.kind === "gravy_boat" ? 370 : 470;
          enemy.vx = Math.cos(aim) * spd;
          enemy.vy = Math.sin(aim) * spd;
        }
      }
      continue;
    }
    if (enemy.state === "charge") {
      enemy.stateTimer -= aiDt;
      const c = clampToArena(enemy.x + enemy.vx * aiDt, enemy.y + enemy.vy * aiDt, enemy.radius);
      enemy.x = c.x;
      enemy.y = c.y;
      if (enemy.kind === "gravy_boat" && nextRand(state) < 0.35) addDecal(state, "gravy", enemy.x, enemy.y, 24, 0.65);
      if (enemy.stateTimer <= 0) {
        enemy.state = "chase";
        enemy.attackCooldown = enemy.kind === "gravy_boat" ? 2.1 : 1.7;
      }
      continue;
    }
    if (enemy.state === "stunned") {
      enemy.stateTimer -= aiDt;
      enemy.vx *= 0.85;
      enemy.vy *= 0.85;
      if (enemy.stateTimer <= 0) enemy.state = "chase";
      continue;
    }

    const speed = enemy.kind === "mini_casserole" ? 140 : enemy.kind === "casserole_blob" ? 88 : enemy.kind === "knife_ninja" ? 135 : 100;
    const stopDist = enemy.kind === "pilgrim_musketeer" ? 230 : enemy.kind === "sous_chef" ? 165 : 24;
    enemy.vx = toTarget.mag > stopDist ? toTarget.x * speed : enemy.vx * 0.85;
    enemy.vy = toTarget.mag > stopDist ? toTarget.y * speed : enemy.vy * 0.85;
    const pos = clampToArena(enemy.x + enemy.vx * aiDt, enemy.y + enemy.vy * aiDt, enemy.radius);
    enemy.x = pos.x;
    enemy.y = pos.y;

    enemy.attackCooldown -= aiDt;
    if (enemy.attackCooldown <= 0 && enemy.kind !== "casserole_blob" && enemy.kind !== "mini_casserole") {
      enemy.state = "telegraph";
      enemy.targetX = target.x;
      enemy.targetY = target.y;
      enemy.stateTimer = enemy.kind === "knife_ninja" ? 0.45 : 0.5;
      if (enemy.kind === "knife_ninja") emitEvent(state, { type: "shing", x: enemy.x, y: enemy.y, text: "SHING!" });
    }
  }
  if (toRemove.size > 0) state.enemies = state.enemies.filter((e) => !toRemove.has(e.id));
}

export function stepHazards(state: GameState, dt: number): void {
  const kept = [];
  for (const h of state.hazards) {
    h.life -= dt;
    if (h.life <= 0) continue;
    if (h.telegraph > 0) {
      h.telegraph = Math.max(0, h.telegraph - dt);
      kept.push(h);
      continue;
    }
    if (h.vx || h.vy) {
      h.x += (h.vx ?? 0) * dt;
      h.y += (h.vy ?? 0) * dt;
    }
    if (h.kind === "gravy_puddle") {
      for (const enemy of state.enemies) {
        if (enemy.state === "pan_ejected" || enemy.slipTimer > 0) continue;
        if (!circleOverlap(h.x, h.y, h.radius, enemy.x, enemy.y, enemy.radius)) continue;
        enemy.slipTimer = 1.4;
        const dir = normalize(enemy.vx || 1, enemy.vy || 0.3);
        enemy.vx = dir.x * 320;
        enemy.vy = dir.y * 320;
      }
    } else if (h.kind === "table_wave" && h.fromPlayer) {
      const owner = state.players.find((p) => p.characterId === "baron") ?? state.players[0];
      for (const enemy of [...state.enemies]) {
        if (circleOverlap(h.x, h.y, h.radius, enemy.x, enemy.y, enemy.radius)) {
          damageEnemy(state, enemy, 55, owner, (h.vx ?? 0) * 0.9, (h.vy ?? 0) * 0.9);
        }
      }
      state.projectiles = state.projectiles.filter(
        (pr) => pr.fromPlayer || !circleOverlap(h.x, h.y, h.radius, pr.x, pr.y, pr.radius),
      );
    } else if (!h.fromPlayer) {
      for (const p of state.players) {
        if (!p.alive || p.downed || p.invulnTimer > 0) continue;
        if (h.kind === "rotisserie_laser") {
          const ang = h.angle ?? 0;
          const dx = p.x - h.x;
          const dy = p.y - h.y;
          const proj = dx * Math.cos(ang) + dy * Math.sin(ang);
          const perp = Math.abs(-dx * Math.sin(ang) + dy * Math.cos(ang));
          if (proj > 0 && proj < h.radius && perp < 24) damagePlayer(state, p);
        } else if (circleOverlap(h.x, h.y, h.radius * 0.82, p.x, p.y, TURKEY_DEFAULTS.radius)) {
          damagePlayer(state, p);
        }
      }
    }
    kept.push(h);
  }
  state.hazards = kept;
}
