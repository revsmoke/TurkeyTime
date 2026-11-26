import { FIXED_DT } from "../shared/constants";
import { createInitialState, stepWorld } from "../shared/engine";
import type {
  ChaosModifierId, GameEvent, GameState, PlayerInput, RoomMemberInfo,
  RoomSummary, TurkeyCharacterId, WsClientMessage, WsServerMessage,
} from "../shared/types";

export interface RoomSocket {
  id: string;
  send: (msg: string) => void;
}

export interface RoomManagerOptions {
  autoTick?: boolean;
  idleTimeoutMs?: number;
  now?: () => number;
}

interface RoomMember {
  socket: RoomSocket;
  playerId: string;
  slot: number;
  name: string;
  characterId: TurkeyCharacterId;
  ready: boolean;
  isHost: boolean;
  latestInput: PlayerInput;
  lastInputSeq: number;
}

export interface ManagedRoom {
  code: string;
  mode: "online" | "royale";
  chaosModifiers: ChaosModifierId[];
  started: boolean;
  members: RoomMember[];
  state: GameState | null;
  pendingEvents: GameEvent[];
  ticksSinceBroadcast: number;
  lastActivityAt: number;
}

const PRESET_CODES = ["GRAV", "YAMS", "BAST", "SAGE", "TART", "GOBL", "FEAS", "CRAN"] as const;
const RANDOM_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ";
const MAX_PLAYERS = 4;
const TICKS_PER_SNAPSHOT = 3;
const TICK_INTERVAL_MS = 1000 / 60;
const DEFAULT_IDLE_TIMEOUT_MS = 5 * 60 * 1000;
const PRUNE_EVERY_TICKS = 300;
const VALID_CHARACTERS = new Set<TurkeyCharacterId>(["cluck", "tina", "baron", "dj"]);
const VALID_CHAOS = new Set<ChaosModifierId>(["big_head", "all_gravy", "turbo_animaniac"]);

const idleInput = (): PlayerInput => ({
  dx: 0, dy: 0, fire: false, dash: false, fury: false, turkeyTime: false,
});

function sanitizeName(raw: unknown): string {
  const trimmed = typeof raw === "string" ? raw.trim().slice(0, 16) : "";
  return trimmed.length > 0 ? trimmed : "TURKEY";
}

function sanitizeCharacter(raw: unknown): TurkeyCharacterId {
  return typeof raw === "string" && VALID_CHARACTERS.has(raw as TurkeyCharacterId)
    ? (raw as TurkeyCharacterId)
    : "cluck";
}

function sanitizeChaos(raw: unknown): ChaosModifierId[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((v): v is ChaosModifierId => typeof v === "string" && VALID_CHAOS.has(v as ChaosModifierId)))];
}

function sanitizeInput(raw: PlayerInput | undefined): PlayerInput {
  if (!raw || typeof raw !== "object") return idleInput();
  const out: PlayerInput = {
    dx: Number.isFinite(raw.dx) ? Math.max(-1, Math.min(1, raw.dx)) : 0,
    dy: Number.isFinite(raw.dy) ? Math.max(-1, Math.min(1, raw.dy)) : 0,
    fire: Boolean(raw.fire),
    dash: Boolean(raw.dash),
    fury: Boolean(raw.fury),
    turkeyTime: Boolean(raw.turkeyTime),
  };
  if (typeof raw.aimX === "number" && Number.isFinite(raw.aimX)) out.aimX = raw.aimX;
  if (typeof raw.aimY === "number" && Number.isFinite(raw.aimY)) out.aimY = raw.aimY;
  if (typeof raw.aimDirX === "number" && Number.isFinite(raw.aimDirX)) out.aimDirX = raw.aimDirX;
  if (typeof raw.aimDirY === "number" && Number.isFinite(raw.aimDirY)) out.aimDirY = raw.aimDirY;
  return out;
}

function sendMsg(socket: RoomSocket, msg: WsServerMessage): void {
  try {
    socket.send(JSON.stringify(msg));
  } catch {
    // Ignore sends to closing sockets
  }
}

function makeMember(
  socket: RoomSocket,
  slot: number,
  name: string,
  characterId: TurkeyCharacterId,
  isHost: boolean,
): RoomMember {
  return {
    socket, playerId: `p${slot + 1}`, slot, name: sanitizeName(name),
    characterId: sanitizeCharacter(characterId), ready: false, isHost,
    latestInput: idleInput(), lastInputSeq: 0,
  };
}

export class RoomManager {
  private readonly rooms = new Map<string, ManagedRoom>();
  private readonly socketToRoom = new Map<string, string>();
  private readonly autoTick: boolean;
  private readonly idleTimeoutMs: number;
  private readonly now: () => number;
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private loopCounter = 0;

  constructor(options: RoomManagerOptions = {}) {
    this.autoTick = options.autoTick ?? true;
    this.idleTimeoutMs = options.idleTimeoutMs ?? DEFAULT_IDLE_TIMEOUT_MS;
    this.now = options.now ?? (() => Date.now());
  }

  public handleMessage(socket: RoomSocket, msg: WsClientMessage): void {
    switch (msg.type) {
      case "ping": return sendMsg(socket, { type: "pong", ts: msg.ts, serverTime: this.now() });
      case "create_room": return this.createRoom(socket, msg.name, msg.characterId, msg.mode, msg.chaosModifiers);
      case "join_room": return this.joinRoom(socket, msg.code, msg.name, msg.characterId);
      case "set_character": return this.updateLobbyMember(socket, (m) => { m.characterId = sanitizeCharacter(msg.characterId); });
      case "set_ready": return this.updateLobbyMember(socket, (m) => { m.ready = Boolean(msg.ready); });
      case "start_game": return this.startGame(socket);
      case "input": return this.recordInput(socket, msg.seq, msg.input);
      case "emote": return this.broadcastEmote(socket, msg.text);
      case "leave_room": return this.removeSocketFromRoom(socket.id);
      default: sendMsg(socket, { type: "error", message: "Unsupported message type" });
    }
  }

  public handleDisconnect(socketId: string): void {
    this.removeSocketFromRoom(socketId);
  }

  public stepRoom(roomOrCode: ManagedRoom | string, dt = FIXED_DT): void {
    const room = typeof roomOrCode === "string" ? this.rooms.get(roomOrCode) : roomOrCode;
    if (!room || !room.started || !room.state) return;

    const inputMap: Record<string, PlayerInput> = {};
    for (const member of room.members) inputMap[member.playerId] = member.latestInput;

    room.state = stepWorld(room.state, inputMap, dt);
    if (room.state.events.length > 0) room.pendingEvents.push(...room.state.events);

    room.ticksSinceBroadcast += 1;
    if (room.ticksSinceBroadcast < TICKS_PER_SNAPSHOT) return;

    const snapshotState: GameState = { ...room.state, events: room.pendingEvents };
    for (const member of room.members) {
      sendMsg(member.socket, { type: "snapshot", ackSeq: member.lastInputSeq, state: snapshotState });
    }
    room.pendingEvents = [];
    room.ticksSinceBroadcast = 0;
  }

  public pruneIdleRooms(nowMs = this.now()): void {
    for (const [code, room] of this.rooms.entries()) {
      if (room.members.length === 0 || nowMs - room.lastActivityAt > this.idleTimeoutMs) {
        for (const member of room.members) this.socketToRoom.delete(member.socket.id);
        this.rooms.delete(code);
      }
    }
    this.syncTickLoop();
  }

  public listPublicRooms(): RoomSummary[] {
    this.pruneIdleRooms();
    return [...this.rooms.values()].map((room) => {
      const host = room.members.find((m) => m.isHost) ?? room.members[0];
      return {
        code: room.code,
        mode: room.mode,
        hostName: host?.name ?? "HOST",
        playerCount: room.members.length,
        maxPlayers: MAX_PLAYERS,
        started: room.started,
      };
    });
  }

  public getActiveRoomCount(): number {
    this.pruneIdleRooms();
    return this.rooms.size;
  }

  public stop(): void {
    if (this.tickTimer !== null) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  private generateCode(): string {
    for (const preset of PRESET_CODES) {
      if (!this.rooms.has(preset)) return preset;
    }
    for (let attempt = 0; attempt < 256; attempt++) {
      let code = "";
      for (let i = 0; i < 4; i++) {
        code += RANDOM_ALPHABET[Math.floor(Math.random() * RANDOM_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return `R${String(this.rooms.size % 999).padStart(3, "0")}`;
  }

  private createRoom(
    socket: RoomSocket,
    name: string,
    characterId: TurkeyCharacterId,
    mode: "online" | "royale",
    chaosModifiers?: ChaosModifierId[],
  ): void {
    this.pruneIdleRooms();
    this.removeSocketFromRoom(socket.id);

    const code = this.generateCode();
    const room: ManagedRoom = {
      code,
      mode: mode === "royale" ? "royale" : "online",
      chaosModifiers: sanitizeChaos(chaosModifiers),
      started: false,
      members: [makeMember(socket, 0, name, characterId, true)],
      state: null,
      pendingEvents: [],
      ticksSinceBroadcast: 0,
      lastActivityAt: this.now(),
    };
    this.rooms.set(code, room);
    this.socketToRoom.set(socket.id, code);
    this.broadcastRoomState(room);
  }

  private joinRoom(socket: RoomSocket, rawCode: string, name: string, characterId: TurkeyCharacterId): void {
    this.pruneIdleRooms();
    const code = typeof rawCode === "string" ? rawCode.trim().toUpperCase() : "";
    const room = this.rooms.get(code);
    if (!room) return sendMsg(socket, { type: "error", message: "Room not found" });
    if (room.started) return sendMsg(socket, { type: "error", message: "Game already in progress" });
    if (room.members.length >= MAX_PLAYERS) return sendMsg(socket, { type: "error", message: "Room is full" });

    this.removeSocketFromRoom(socket.id);
    room.members.push(makeMember(socket, room.members.length, name, characterId, false));
    room.lastActivityAt = this.now();
    this.socketToRoom.set(socket.id, code);
    this.broadcastRoomState(room);
  }

  private getMemberContext(socketId: string): { room: ManagedRoom; member: RoomMember } | null {
    const code = this.socketToRoom.get(socketId);
    const room = code ? this.rooms.get(code) : undefined;
    const member = room?.members.find((m) => m.socket.id === socketId);
    return room && member ? { room, member } : null;
  }

  private updateLobbyMember(socket: RoomSocket, mutate: (member: RoomMember) => void): void {
    const ctx = this.getMemberContext(socket.id);
    if (!ctx) return sendMsg(socket, { type: "error", message: "Not in a room" });
    if (ctx.room.started) return;
    mutate(ctx.member);
    ctx.room.lastActivityAt = this.now();
    this.broadcastRoomState(ctx.room);
  }

  private startGame(socket: RoomSocket): void {
    const ctx = this.getMemberContext(socket.id);
    if (!ctx) return sendMsg(socket, { type: "error", message: "Not in a room" });
    if (!ctx.member.isHost) return sendMsg(socket, { type: "error", message: "Only the host can start the game" });
    if (ctx.room.started) return sendMsg(socket, { type: "error", message: "Game already started" });

    const { room } = ctx;
    room.started = true;
    room.pendingEvents = [];
    room.ticksSinceBroadcast = 0;
    room.lastActivityAt = this.now();
    room.state = createInitialState({
      mode: room.mode,
      characters: room.members.map((m) => m.characterId),
      names: room.members.map((m) => m.name),
      chaosModifiers: room.chaosModifiers,
      skipIntro: false,
    });

    this.broadcastRoomState(room);
    for (const member of room.members) {
      sendMsg(member.socket, { type: "game_started", code: room.code, state: room.state });
    }
    this.syncTickLoop();
  }

  private recordInput(socket: RoomSocket, seq: number, input: PlayerInput): void {
    const ctx = this.getMemberContext(socket.id);
    if (!ctx || !ctx.room.started) return;
    if (typeof seq === "number" && Number.isFinite(seq) && seq >= ctx.member.lastInputSeq) {
      ctx.member.lastInputSeq = Math.floor(seq);
    }
    ctx.member.latestInput = sanitizeInput(input);
    ctx.room.lastActivityAt = this.now();
  }

  private broadcastEmote(socket: RoomSocket, rawText: string): void {
    const ctx = this.getMemberContext(socket.id);
    if (!ctx) return sendMsg(socket, { type: "error", message: "Not in a room" });
    const text = typeof rawText === "string" ? rawText.trim().slice(0, 60) : "";
    if (!text) return;
    ctx.room.lastActivityAt = this.now();
    const payload: WsServerMessage = {
      type: "emote",
      playerId: ctx.member.playerId,
      name: ctx.member.name,
      text,
    };
    for (const member of ctx.room.members) sendMsg(member.socket, payload);
  }

  private removeSocketFromRoom(socketId: string): void {
    const code = this.socketToRoom.get(socketId);
    if (!code) return;
    this.socketToRoom.delete(socketId);
    const room = this.rooms.get(code);
    if (!room) return;

    const idx = room.members.findIndex((m) => m.socket.id === socketId);
    if (idx === -1) return;
    const [removed] = room.members.splice(idx, 1);

    if (room.members.length === 0) {
      this.rooms.delete(code);
      return this.syncTickLoop();
    }
    if (!room.started) {
      room.members.forEach((m, index) => {
        m.slot = index;
        m.playerId = `p${index + 1}`;
      });
    }
    if (removed?.isHost && room.members[0]) room.members[0].isHost = true;

    room.lastActivityAt = this.now();
    this.broadcastRoomState(room);
    this.syncTickLoop();
  }

  private broadcastRoomState(room: ManagedRoom): void {
    const members: RoomMemberInfo[] = room.members.map(({ playerId, slot, name, characterId, ready, isHost }) => ({
      playerId, slot, name, characterId, ready, isHost,
    }));
    for (const member of room.members) {
      sendMsg(member.socket, {
        type: "room_state", code: room.code, mode: room.mode,
        started: room.started, youId: member.playerId, members,
      });
    }
  }

  private syncTickLoop(): void {
    if (!this.autoTick) return;
    const shouldRun = [...this.rooms.values()].some((r) => r.started);
    if (shouldRun && this.tickTimer === null) {
      this.tickTimer = setInterval(() => {
        this.loopCounter += 1;
        for (const room of this.rooms.values()) {
          if (room.started) this.stepRoom(room, FIXED_DT);
        }
        if (this.loopCounter % PRUNE_EVERY_TICKS === 0) this.pruneIdleRooms();
      }, TICK_INTERVAL_MS);
    } else if (!shouldRun && this.tickTimer !== null) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }
}
