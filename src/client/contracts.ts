import type { GameEvent, GameState, TurkeyCharacterId } from "../shared/types";

export interface ArtAssets {
  titleSplash: HTMLImageElement | null;
  arenaDining: HTMLImageElement | null;
  arenaParade: HTMLImageElement | null;
  arenaPardon: HTMLImageElement | null;
  portraitsSquad: HTMLImageElement | null;
  portraitBossChef: HTMLImageElement | null;
  portraitBossPilgrim: HTMLImageElement | null;
  cardEndBackdrop: HTMLImageElement | null;
  loaded: boolean;
}

export interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: "feather" | "smoke" | "spark" | "confetti" | "gravy" | "pan";
  rotation: number;
  rotSpeed: number;
}

export interface ComicPopup {
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
  rotation: number;
}

export interface FxSystem {
  particles: FxParticle[];
  popups: ComicPopup[];
  ingestEvents: (events: GameEvent[]) => void;
  update: (dt: number) => void;
  render: (ctx: CanvasRenderingContext2D, boilTick: number) => void;
  clear: () => void;
}

export interface AudioController {
  unlock: () => void;
  isMuted: () => boolean;
  setMuted: (muted: boolean) => void;
  toggleMute: () => boolean;
  setMusicMood: (mood: "menu" | "action" | "boss" | "turkey_time" | "victory" | "silent") => void;
  playEvents: (events: GameEvent[]) => void;
  playUiClick: () => void;
}

export interface RenderOptions {
  tvFx: boolean;
  bigHead: boolean;
  localPlayerId?: string;
  camera?: { x: number; y: number };
}

export interface SceneRenderer {
  renderGameFrame: (
    ctx: CanvasRenderingContext2D,
    state: GameState,
    assets: ArtAssets,
    fx: FxSystem,
    opts: RenderOptions,
  ) => void;
}

export interface CharacterCardInfo {
  id: TurkeyCharacterId;
  name: string;
}

export interface WsRoomCallbacks {
  onOpen?: () => void;
  onClose?: () => void;
  onRoomState?: (msg: {
    code: string;
    mode: "online" | "royale";
    started: boolean;
    youId: string;
    members: import("../shared/types").RoomMemberInfo[];
  }) => void;
  onGameStarted?: (msg: { code: string; state: GameState }) => void;
  onSnapshot?: (msg: { ackSeq: number; state: GameState }) => void;
  onEmote?: (msg: { playerId: string; name: string; text: string }) => void;
  onError?: (message: string) => void;
}

export interface WsRoomClient {
  connect: () => void;
  disconnect: () => void;
  isConnected: () => boolean;
  createRoom: (name: string, characterId: TurkeyCharacterId, mode: "online" | "royale", chaosModifiers?: import("../shared/types").ChaosModifierId[]) => void;
  joinRoom: (code: string, name: string, characterId: TurkeyCharacterId) => void;
  setCharacter: (characterId: TurkeyCharacterId) => void;
  setReady: (ready: boolean) => void;
  startGame: () => void;
  sendInput: (seq: number, input: import("../shared/types").PlayerInput) => void;
  sendEmote: (text: string) => void;
  leaveRoom: () => void;
}
