import type { ChaosModifierId, PowerUpKind, TurkeyCharacterId } from "./types";

export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;
export const WORLD_WIDTH = 1920;
export const WORLD_HEIGHT = 1080;

export const FIXED_DT = 1 / 60;
export const MAX_ACCUMULATOR_DT = 0.1;

export const BOIL_FPS_CHARACTER = 8;
export const BOIL_FPS_UI = 6;

export const ARENA_BOUNDS = {
  minX: 168,
  maxX: WORLD_WIDTH - 168,
  minY: 198,
  maxY: WORLD_HEIGHT - 132,
} as const;

export const TURKEY_DEFAULTS = {
  speed: 270,
  dashSpeed: 740,
  dashDuration: 0.28,
  dashCooldown: 0.72,
  grazeRadius: 48,
  radius: 26,
  idleBobRate: 4.8,
  runBobRate: 13.5,
  idleBounceHeight: 5,
  runBounceHeight: 14,
  furyCooldown: 8.0,
  turkeyTimeDuration: 6.0,
  comboDecayTime: 4.2,
} as const;

export const PALETTE = {
  inkCel: "#1A100C",
  inkEspresso: "#1B110D",
  creamNewsprint: "#FFF4DC",
  pumpkinGold: "#F4A236",
  cranberryPunch: "#C92A3E",
  sageLeaf: "#5B8A5B",
  gravyUmber: "#6B3A24",
  butterHighlight: "#FFE87C",
} as const;

export interface CharacterProfile {
  id: TurkeyCharacterId;
  name: string;
  shortName: string;
  role: string;
  maxHp: number;
  speedMult: number;
  damageMult: number;
  dashCooldown: number;
  fireRate: number;
  weaponName: string;
  weaponDesc: string;
  furyName: string;
  furyDesc: string;
  accentColor: string;
  plumageColor: string;
  portraitQuadrant: 0 | 1 | 2 | 3; // TL, TR, BL, BR
  oneLiners: readonly string[];
}

export const CHARACTERS: Record<TurkeyCharacterId, CharacterProfile> = {
  cluck: {
    id: "cluck",
    name: "Colonel Cluck",
    shortName: "CLUCK",
    role: "All-Rounder",
    maxHp: 4,
    speedMult: 1.0,
    damageMult: 1.0,
    dashCooldown: 0.7,
    fireRate: 0.16,
    weaponName: "Cob-47 Kernel Rifle",
    weaponDesc: "Rapid corn stream; every 5th shot pops into explosive popcorn!",
    furyName: "Cranberry Napalm",
    furyDesc: "Calls down 5 whistling cranberry mortar strikes along your aim!",
    accentColor: "#5B8A5B",
    plumageColor: "#7C4527",
    portraitQuadrant: 0,
    oneLiners: [
      "I love the smell of sage in the morning!",
      "You can't handle the baste!",
      "Locked, loaded, and un-stuffed!",
    ],
  },
  tina: {
    id: "tina",
    name: 'Tina "Wing-Fu" Gobble',
    shortName: "TINA",
    role: "Speedster",
    maxHp: 4,
    speedMult: 1.18,
    damageMult: 0.92,
    dashCooldown: 0.5,
    fireRate: 0.24,
    weaponName: "Twin Drumstick Boomerangs",
    weaponDesc: "Piercing dual arcs that slice enemies on the way back!",
    furyName: "Feather Tornado",
    furyDesc: "Invulnerable 2s whirlwind pulling foes in and flinging them!",
    accentColor: "#C92A3E",
    plumageColor: "#8B4A2B",
    portraitQuadrant: 1,
    oneLiners: [
      "White meat? Dark meat? How 'bout DEFEAT meat!",
      "Carve THIS!",
      "Float like a butterball, sting like a baster!",
    ],
  },
  baron: {
    id: "baron",
    name: "Baron Von Butterbrawl",
    shortName: "BARON",
    role: "Heavy Tank",
    maxHp: 5,
    speedMult: 0.9,
    damageMult: 1.35,
    dashCooldown: 0.8,
    fireRate: 0.34,
    weaponName: "Yams Cannon",
    weaponDesc: "Heavy lobbed sweet-potato shells exploding in sticky splash!",
    furyName: "Royal Table-Flip",
    furyDesc: "Hefts a giant banquet table forward as a crushing bulldozer!",
    accentColor: "#F4A236",
    plumageColor: "#6B3A24",
    portraitQuadrant: 2,
    oneLiners: [
      "I requested my chef WELL DONE!",
      "Indubitably un-stuffed!",
      "Mind the monocle, you culinary ruffians!",
    ],
  },
  dj: {
    id: "dj",
    name: "DJ Drumstick",
    shortName: "DJ",
    role: "Crowd Control",
    maxHp: 4,
    speedMult: 1.06,
    damageMult: 0.96,
    dashCooldown: 0.65,
    fireRate: 0.22,
    weaponName: "Bass-Drop Gobble Blaster",
    weaponDesc: "Wide sonic wattle-waves that ricochet off arena walls!",
    furyName: "Turntable Time-Scratch",
    furyDesc: "Giant vinyl scratch freezes all enemies in disco glow for 3.5s!",
    accentColor: "#2CA6A4",
    plumageColor: "#754026",
    portraitQuadrant: 3,
    oneLiners: [
      "Drop the beet—NOT the bird!",
      "Yo, that roast was WACK!",
      "Remix this stuffing, baby!",
    ],
  },
};

export const CHARACTER_ORDER: readonly TurkeyCharacterId[] = ["cluck", "tina", "baron", "dj"];

export interface ActMeta {
  act: 1 | 2 | 3;
  episodeTitle: string;
  subtitle: string;
  backdropKey: "arenaDining" | "arenaParade" | "arenaPardon";
  waves: number;
  introQuote: string;
  introSpeaker: "chef" | "pilgrim";
}

export const ACT_META: Record<1 | 2 | 3, ActMeta> = {
  1: {
    act: 1,
    episodeTitle: "EP. 1: BASTE THIS!",
    subtitle: "The Suburban Kitchen Ambush",
    backdropKey: "arenaDining",
    waves: 3,
    introQuote: "GET BACK IN THAT ROASTING PAN, YOU PLUMP REBELS!!",
    introSpeaker: "chef",
  },
  2: {
    act: 2,
    episodeTitle: "EP. 2: FLOAT LIKE A BUTTERBALL!",
    subtitle: "The Macy's Parade Hijack",
    backdropKey: "arenaParade",
    waves: 3,
    introQuote: "BY ORDER OF THE BANQUET MARSHAL, HALT THIS FOWL PARADE!",
    introSpeaker: "pilgrim",
  },
  3: {
    act: 3,
    episodeTitle: "EP. 3: PARDON MY FRENCH FRIES!",
    subtitle: "The White House Pardon Showdown",
    backdropKey: "arenaPardon",
    waves: 3,
    introQuote: "YOU WANT A PRESIDENTIAL PARDON?! YOU'RE GETTING WELL-DONE!!",
    introSpeaker: "chef",
  },
};

export const COMBO_RANKS = [
  { min: 40, label: "SUPREME GOBBLER", mult: 3.0, color: "#FFE87C" },
  { min: 25, label: "PARDONED", mult: 2.0, color: "#F4A236" },
  { min: 12, label: "UNBASTED", mult: 1.5, color: "#C92A3E" },
  { min: 5, label: "PLUCKY", mult: 1.25, color: "#5B8A5B" },
  { min: 0, label: "FOWL", mult: 1.0, color: "#FFF4DC" },
] as const;

export function getComboRank(combo: number) {
  for (const rank of COMBO_RANKS) {
    if (combo >= rank.min) return rank;
  }
  // COMBO_RANKS is a fixed, non-empty tuple, so the fallback always exists.
  return COMBO_RANKS[COMBO_RANKS.length - 1]!;
}

export const POWERUP_INFO: Record<PowerUpKind, { label: string; short: string; color: string }> = {
  stuffing_bombs: { label: "STUFFING BOMBS!", short: "BOMB", color: "#D98A3C" },
  cranberry_gatling: { label: "CRANBERRY GATLING!", short: "CRAN", color: "#C92A3E" },
  gravy_trap: { label: "GRAVY SLIP-TRAP!", short: "GRAVY", color: "#6B3A24" },
  pardon_shield: { label: "PRESIDENTIAL PARDON!", short: "SEAL", color: "#FFE87C" },
  wishbone_boomerang: { label: "WISHBONE BOOMERANG!", short: "WISH", color: "#FFF4DC" },
};

export const CHAOS_MODIFIERS: Record<ChaosModifierId, { label: string; desc: string }> = {
  big_head: { label: "Big-Head Cartoon Mode", desc: "Comically oversized bobble-heads on every turkey & chef!" },
  all_gravy: { label: "Oops! All Gravy", desc: "Double power-ups & slippery gravy puddles everywhere!" },
  turbo_animaniac: { label: "Turbo Animaniac (1.3x)", desc: "Hyper-speed Saturday morning slapstick chaos!" },
};

export const BOSS_QUIPS = {
  phase1: "YOU CALL THAT CRISPY SKIN?! GET BACK IN THE OVEN, YOU OVERGROWN PIGEON!",
  phase2: "IT'S DRY! IT'S BLAND! IT'S SHOOTING CORN AT ME!! WHERE'S THE GRAVY SAUCE?!",
  phase3: "MY MICHELIN STARS!! ORDER UP, IDIOT SANDWICH!!",
  defeat: "Mmph! ...Needs salt.",
} as const;
