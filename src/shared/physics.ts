import { ARENA_BOUNDS, CHARACTERS, WORLD_HEIGHT, WORLD_WIDTH } from "./constants";
import type {
  DecalEntity,
  EnemyEntity,
  GameEvent,
  GameState,
  MoveInput,
  PlayerInput,
  ProjectileEntity,
  TurkeyCharacterId,
  TurkeyEntity,
} from "./types";

const MAX_DECALS = 64;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function nextRand(state: GameState): number {
  state.rngSeed = (state.rngSeed + 0x6d2b79f5) >>> 0;
  let t = state.rngSeed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randRange(state: GameState, min: number, max: number): number {
  return min + nextRand(state) * (max - min);
}

export function nextId(state: GameState, prefix: string): string {
  const id = state.nextEntityId;
  state.nextEntityId += 1;
  return `${prefix}_${id}`;
}

export function clampToArena(x: number, y: number, margin = 0): { x: number; y: number } {
  return {
    x: clamp(x, ARENA_BOUNDS.minX + margin, ARENA_BOUNDS.maxX - margin),
    y: clamp(y, ARENA_BOUNDS.minY + margin, ARENA_BOUNDS.maxY - margin),
  };
}

export function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

export function normalize(x: number, y: number): { x: number; y: number; mag: number } {
  const mag = Math.hypot(x, y);
  if (mag < 1e-6) return { x: 0, y: 0, mag: 0 };
  return { x: x / mag, y: y / mag, mag };
}

export function circleOverlap(
  ax: number,
  ay: number,
  ar: number,
  bx: number,
  by: number,
  br: number,
): boolean {
  const r = ar + br;
  return distSq(ax, ay, bx, by) <= r * r;
}

export function updateSquashSpring(
  entity: { squashX: number; squashY: number; squashVelX?: number; squashVelY?: number },
  dt: number,
): void {
  if (entity.squashVelX !== undefined && entity.squashVelY !== undefined) {
    const accX = (1 - entity.squashX) * 180 - entity.squashVelX * 16;
    const accY = (1 - entity.squashY) * 180 - entity.squashVelY * 16;
    entity.squashVelX += accX * dt;
    entity.squashVelY += accY * dt;
    entity.squashX = clamp(entity.squashX + entity.squashVelX * dt, 0.55, 1.6);
    entity.squashY = clamp(entity.squashY + entity.squashVelY * dt, 0.55, 1.6);
    return;
  }
  const alpha = Math.min(1, dt * 12);
  entity.squashX += (1 - entity.squashX) * alpha;
  entity.squashY += (1 - entity.squashY) * alpha;
}

function angleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

export function findSmartAimAngle(
  player: TurkeyEntity,
  enemies: EnemyEntity[],
  fallbackAngle?: number,
  input?: Partial<PlayerInput>,
): number {
  if (
    input?.aimX !== undefined &&
    input?.aimY !== undefined &&
    Number.isFinite(input.aimX) &&
    Number.isFinite(input.aimY)
  ) {
    return Math.atan2(input.aimY - player.y, input.aimX - player.x);
  }
  const adx = input?.aimDirX ?? 0;
  const ady = input?.aimDirY ?? 0;
  if (Number.isFinite(adx) && Number.isFinite(ady) && Math.hypot(adx, ady) > 0.1) {
    return Math.atan2(ady, adx);
  }
  const baseAngle = fallbackAngle !== undefined ? fallbackAngle : player.facing === 1 ? 0 : Math.PI;
  let bestConeAngle: number | null = null;
  let bestConeDistSq = 580 * 580;
  let bestAnyAngle: number | null = null;
  let bestAnyDistSq = 380 * 380;

  for (const enemy of enemies) {
    if (enemy.hp <= 0 || enemy.state === "pan_ejected") continue;
    const d2 = distSq(player.x, player.y, enemy.x, enemy.y);
    const ang = Math.atan2(enemy.y - player.y, enemy.x - player.x);
    if (d2 < bestConeDistSq && angleDiff(ang, baseAngle) <= (Math.PI * 115) / 180) {
      bestConeDistSq = d2;
      bestConeAngle = ang;
    }
    if (d2 < bestAnyDistSq) {
      bestAnyDistSq = d2;
      bestAnyAngle = ang;
    }
  }
  return bestConeAngle ?? bestAnyAngle ?? baseAngle;
}

export function emitEvent(state: GameState, event: GameEvent): void {
  state.events.push(event);
}

export function addDecal(
  state: GameState,
  kind: DecalEntity["kind"],
  x: number,
  y: number,
  radius: number,
  alpha = 0.72,
): void {
  state.decals.push({
    id: nextId(state, "dec"),
    kind,
    x,
    y,
    radius,
    alpha,
    rotation: nextRand(state) * Math.PI * 2,
  });
  if (state.decals.length > MAX_DECALS) state.decals.shift();
}

export function normalizePlayerInput(raw: PlayerInput | MoveInput | undefined): PlayerInput {
  if (!raw) return { dx: 0, dy: 0, fire: false, dash: false, fury: false, turkeyTime: false };
  const dx = Number.isFinite(raw.dx) ? raw.dx : 0;
  const dy = Number.isFinite(raw.dy) ? raw.dy : 0;
  return "fire" in raw ? { ...raw, dx, dy } : { dx, dy, fire: false, dash: false, fury: false, turkeyTime: false };
}

export function cloneState(state: GameState): GameState {
  const players = state.players.map((p) => ({ ...p }));
  return {
    ...state,
    chaosModifiers: [...state.chaosModifiers],
    players,
    turkey: players[0]!,
    enemies: state.enemies.map((e) => ({ ...e })),
    projectiles: state.projectiles.map((p) => ({ ...p, grazedBy: p.grazedBy ? [...p.grazedBy] : undefined })),
    powerUps: state.powerUps.map((p) => ({ ...p })),
    hazards: state.hazards.map((h) => ({ ...h })),
    decals: state.decals.map((d) => ({ ...d })),
    banter: state.banter ? { ...state.banter } : null,
    events: [],
  };
}

export function createTurkeyPlayer(
  slot: number,
  characterId: TurkeyCharacterId,
  name: string | undefined,
  total: number,
): TurkeyEntity {
  const profile = CHARACTERS[characterId];
  const spread = total > 1 ? (slot - (total - 1) / 2) * 90 : 0;
  return {
    id: `p${slot + 1}`,
    slot,
    characterId,
    name: name ?? profile.shortName,
    x: WORLD_WIDTH / 2 + spread,
    y: WORLD_HEIGHT / 2,
    vx: 0,
    vy: 0,
    aimAngle: 0,
    facing: 1,
    hp: profile.maxHp,
    maxHp: profile.maxHp,
    shieldHits: 0,
    alive: true,
    downed: false,
    reviveProgress: 0,
    invulnTimer: 1.5,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 1,
    dashDirY: 0,
    fireCooldown: 0,
    shotsFired: 0,
    furyCooldown: 0,
    furyActiveTimer: 0,
    activePowerUp: null,
    powerUpTimer: 0,
    powerUpAmmo: 0,
    bobPhase: 0,
    bounceZ: 0,
    snoodAngle: 0,
    snoodVel: 0,
    squashX: 1,
    squashY: 1,
    squashVelX: 0,
    squashVelY: 0,
    hitFlashTimer: 0,
    cheerTimer: 0,
    isMoving: false,
    score: 0,
  };
}

export function spawnPlayerShot(
  state: GameState,
  player: TurkeyEntity,
  kind: ProjectileEntity["kind"],
  angle: number,
  speed: number,
  radius: number,
  damage: number,
  life: number,
  pierce = 0,
  bounces = 0,
): void {
  state.projectiles.push({
    id: nextId(state, "pp"),
    ownerId: player.id,
    fromPlayer: true,
    kind,
    x: player.x + Math.cos(angle) * 24,
    y: player.y + Math.sin(angle) * 24,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    damage,
    life,
    maxLife: life,
    pierce,
    bounces,
    rotation: angle,
  });
}

export function firePlayerWeapon(state: GameState, player: TurkeyEntity): void {
  const profile = CHARACTERS[player.characterId];
  const dmg = profile.damageMult;
  const ang = player.aimAngle;
  player.shotsFired += 1;
  player.squashX = 0.84;
  player.squashY = 1.18;
  emitEvent(state, { type: "shoot", x: player.x, y: player.y, characterId: player.characterId });

  if (player.activePowerUp === "stuffing_bombs" && player.powerUpAmmo > 0) {
    spawnPlayerShot(state, player, "stuffing_grenade", ang, 470, 14, 42 * dmg, 1.1);
    player.powerUpAmmo -= 1;
    if (player.powerUpAmmo <= 0) player.activePowerUp = null;
    player.fireCooldown = 0.28;
    return;
  }
  if (player.activePowerUp === "cranberry_gatling") {
    spawnPlayerShot(state, player, "cranberry_slug", ang, 760, 9, 14 * dmg, 1.1, 4);
    player.fireCooldown = 0.075;
    return;
  }
  if (player.activePowerUp === "wishbone_boomerang") {
    spawnPlayerShot(state, player, "wishbone_blade", ang - 0.16, 540, 14, 24 * dmg, 1.0, 6);
    spawnPlayerShot(state, player, "wishbone_blade", ang + 0.16, 540, 14, 24 * dmg, 1.0, 6);
    player.fireCooldown = profile.fireRate;
    return;
  }

  player.fireCooldown = profile.fireRate;
  if (player.characterId === "cluck") {
    if (player.shotsFired % 5 === 0) {
      spawnPlayerShot(state, player, "popcorn_burst", ang, 540, 14, 28 * dmg, 1.2);
      emitEvent(state, { type: "popcorn", x: player.x, y: player.y, text: "POP!" });
    } else {
      spawnPlayerShot(state, player, "corn_kernel", ang, 660, 7, 12 * dmg, 1.1);
    }
  } else if (player.characterId === "tina") {
    spawnPlayerShot(state, player, "drumstick_boomerang", ang - 0.18, 520, 13, 14 * dmg, 1.0, 6);
    spawnPlayerShot(state, player, "drumstick_boomerang", ang + 0.18, 520, 13, 14 * dmg, 1.0, 6);
  } else if (player.characterId === "baron") {
    spawnPlayerShot(state, player, "yam_shell", ang, 460, 13, 30 * dmg, 1.15);
  } else {
    spawnPlayerShot(state, player, "bass_wave", ang, 500, 18, 16 * dmg, 1.4, 2, 2);
  }
}
