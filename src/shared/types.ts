export type GameMode = "solo" | "local2p" | "online" | "royale";
export type ScoreFilterMode = "solo" | "local2p" | "online" | "all";
export type TurkeyCharacterId = "cluck" | "tina" | "baron" | "dj";
export type ChaosModifierId = "big_head" | "all_gravy" | "turbo_animaniac";

export type EnemyKind =
  | "sous_chef"
  | "casserole_blob"
  | "mini_casserole"
  | "gelatin_mold"
  | "pilgrim_musketeer"
  | "gravy_boat"
  | "knife_ninja"
  | "boss_carvsey";

export type PowerUpKind =
  | "stuffing_bombs"
  | "cranberry_gatling"
  | "gravy_trap"
  | "pardon_shield"
  | "wishbone_boomerang";

export type ProjectileKind =
  | "corn_kernel"
  | "popcorn_burst"
  | "drumstick_boomerang"
  | "yam_shell"
  | "bass_wave"
  | "cranberry_slug"
  | "stuffing_grenade"
  | "wishbone_blade"
  | "cranberry_mortar"
  | "broth_glob"
  | "butter_pat"
  | "homing_baster"
  | "chef_flame"
  | "salt_shaker";

export type HazardKind = "gravy_puddle" | "frying_pan" | "parade_balloon" | "rotisserie_laser" | "table_wave";

export type GamePhase = "playing" | "act_intro" | "victory" | "gameover";

export interface PlayerInput {
  dx: number;
  dy: number;
  aimX?: number;
  aimY?: number;
  aimDirX?: number;
  aimDirY?: number;
  fire: boolean;
  dash: boolean;
  fury: boolean;
  turkeyTime: boolean;
}

export interface MoveInput {
  dx: number;
  dy: number;
}

export interface TurkeyEntity {
  id: string;
  slot: number; // 0..3
  characterId: TurkeyCharacterId;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  aimAngle: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  shieldHits: number;
  alive: boolean;
  downed: boolean;
  reviveProgress: number; // 0..1.5s for co-op pot revive
  invulnTimer: number;
  dashTimer: number;
  dashCooldown: number;
  dashDirX: number;
  dashDirY: number;
  fireCooldown: number;
  shotsFired: number;
  furyCooldown: number;
  furyActiveTimer: number;
  activePowerUp: PowerUpKind | null;
  powerUpTimer: number;
  powerUpAmmo: number;
  bobPhase: number;
  bounceZ: number;
  snoodAngle: number;
  snoodVel: number;
  squashX: number;
  squashY: number;
  squashVelX: number;
  squashVelY: number;
  hitFlashTimer: number;
  cheerTimer: number;
  isMoving: boolean;
  score: number;
}

export interface EnemyEntity {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  state: "idle" | "chase" | "telegraph" | "attack" | "charge" | "stunned" | "pan_ejected";
  stateTimer: number;
  attackCooldown: number;
  targetX: number;
  targetY: number;
  bobPhase: number;
  squashX: number;
  squashY: number;
  hitFlashTimer: number;
  freezeTimer: number;
  slipTimer: number;
  bossPhase?: 1 | 2 | 3;
  weakPointTimer?: number;
  laserAngle?: number;
  points: number;
}

export interface ProjectileEntity {
  id: string;
  ownerId: string;
  fromPlayer: boolean;
  kind: ProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  pierce: number;
  bounces: number;
  returning?: boolean;
  rotation: number;
  grazedBy?: string[];
  targetX?: number;
  targetY?: number;
}

export interface PowerUpEntity {
  id: string;
  kind: PowerUpKind;
  x: number;
  y: number;
  life: number;
  bobPhase: number;
}

export interface HazardEntity {
  id: string;
  kind: HazardKind;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  radius: number;
  life: number;
  maxLife: number;
  telegraph: number; // > 0 means warning phase before active
  fromPlayer: boolean;
  angle?: number;
}

export interface DecalEntity {
  id: string;
  kind: "gravy" | "cranberry" | "scorch" | "confetti";
  x: number;
  y: number;
  radius: number;
  alpha: number;
  rotation: number;
}

export interface BanterMessage {
  speaker: "cluck" | "tina" | "baron" | "dj" | "chef" | "pilgrim" | "announcer";
  name: string;
  text: string;
  timer: number;
}

export type GameEventType =
  | "shoot"
  | "dash"
  | "close_shave"
  | "fury"
  | "turkey_time_ready"
  | "turkey_time_start"
  | "tables_turned"
  | "enemy_hit"
  | "enemy_ko"
  | "player_hit"
  | "player_down"
  | "player_revive"
  | "pickup"
  | "veto_reflect"
  | "wave_clear"
  | "act_start"
  | "boss_phase"
  | "boss_ko"
  | "splat"
  | "shing"
  | "popcorn"
  | "combo_up";

export interface GameEvent {
  type: GameEventType;
  x: number;
  y: number;
  text?: string;
  color?: string;
  characterId?: TurkeyCharacterId;
  value?: number;
}

export interface GameState {
  tick: number;
  elapsed: number;
  boilTick: number;
  mode: GameMode;
  endless: boolean;
  chaosModifiers: ChaosModifierId[];
  phase: GamePhase;
  phaseTimer: number;
  act: 1 | 2 | 3;
  wave: number;
  wavesInAct: number;
  waveClearTimer: number;
  score: number;
  combo: number;
  maxCombo: number;
  comboTimer: number;
  ovenMeter: number; // 0..100
  turkeyTimeTimer: number; // >0 when active (6s)
  hitstopTimer: number;
  screenShake: number;
  broilRingRadius: number; // For Royale versus mode
  royaleTimer: number;
  players: TurkeyEntity[];
  turkey: TurkeyEntity; // Alias to players[0] for Pass 0 compat
  enemies: EnemyEntity[];
  projectiles: ProjectileEntity[];
  powerUps: PowerUpEntity[];
  hazards: HazardEntity[];
  decals: DecalEntity[];
  banter: BanterMessage | null;
  events: GameEvent[];
  nextEntityId: number;
  rngSeed: number;
}

export interface ScoreEntry {
  id: number;
  playerNames: string;
  mode: GameMode;
  score: number;
  actReached: number;
  maxCombo: number;
  chaosModifiers: string[];
  createdAt: string;
}

export interface NewScoreInput {
  playerNames: string;
  mode: GameMode;
  score: number;
  actReached: number;
  maxCombo: number;
  chaosModifiers: string[];
}

export interface ScoreCreateResponse {
  entry: ScoreEntry;
  rank: number;
}

export interface ScoresListResponse {
  scores: ScoreEntry[];
}

export interface HealthResponse {
  ok: boolean;
  uptimeMs: number;
  activeRooms: number;
  dbOk: boolean;
}

export interface LanInfoResponse {
  ip: string;
  port: number;
  url: string;
  publicUrl?: string;
}

export interface RoomMemberInfo {
  playerId: string;
  slot: number;
  name: string;
  characterId: TurkeyCharacterId;
  ready: boolean;
  isHost: boolean;
}

export interface RoomSummary {
  code: string;
  mode: "online" | "royale";
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  started: boolean;
}

export type WsClientMessage =
  | { type: "ping"; ts: number }
  | { type: "create_room"; name: string; characterId: TurkeyCharacterId; mode: "online" | "royale"; chaosModifiers?: ChaosModifierId[] }
  | { type: "join_room"; code: string; name: string; characterId: TurkeyCharacterId }
  | { type: "set_character"; characterId: TurkeyCharacterId }
  | { type: "set_ready"; ready: boolean }
  | { type: "start_game" }
  | { type: "input"; seq: number; input: PlayerInput }
  | { type: "emote"; text: string }
  | { type: "leave_room" };

export type WsServerMessage =
  | { type: "welcome"; serverTime: number; pass: number; clientId?: string }
  | { type: "pong"; ts: number; serverTime: number }
  | { type: "room_state"; code: string; mode: "online" | "royale"; started: boolean; youId: string; members: RoomMemberInfo[] }
  | { type: "game_started"; code: string; state: GameState }
  | { type: "snapshot"; ackSeq: number; state: GameState }
  | { type: "emote"; playerId: string; name: string; text: string }
  | { type: "error"; message: string };
