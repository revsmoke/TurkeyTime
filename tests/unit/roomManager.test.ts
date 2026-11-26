import { describe, expect, test } from "bun:test";
import { FIXED_DT } from "../../src/shared/constants";
import type { PlayerInput, WsServerMessage } from "../../src/shared/types";
import { createWsRoomClient } from "../../src/client/net/wsClient";
import { RoomManager, type RoomSocket } from "../../src/server/roomManager";

interface MockSocket extends RoomSocket {
  sent: WsServerMessage[];
  last: () => WsServerMessage | undefined;
  clear: () => void;
}

function makeSocket(id: string): MockSocket {
  const sent: WsServerMessage[] = [];
  return {
    id,
    sent,
    send(raw: string) {
      sent.push(JSON.parse(raw) as WsServerMessage);
    },
    last() {
      return sent[sent.length - 1];
    },
    clear() {
      sent.length = 0;
    },
  };
}

const IDLE_INPUT: PlayerInput = {
  dx: 0,
  dy: 0,
  fire: false,
  dash: false,
  fury: false,
  turkeyTime: false,
};

describe("RoomManager", () => {
  test("assigns Thanksgiving preset room codes first, then valid 4-char random codes without O/I/L", () => {
    const manager = new RoomManager({ autoTick: false });
    const presets = ["GRAV", "YAMS", "BAST", "SAGE", "TART", "GOBL", "FEAS", "CRAN"];
    const seen = new Set<string>();

    for (let i = 0; i < 12; i++) {
      const sock = makeSocket(`s_${i}`);
      manager.handleMessage(sock, {
        type: "create_room",
        name: `P${i}`,
        characterId: "cluck",
        mode: "online",
      });
      const msg = sock.last();
      expect(msg?.type).toBe("room_state");
      if (msg?.type === "room_state") {
        expect(seen.has(msg.code)).toBe(false);
        seen.add(msg.code);
        if (i < presets.length) {
          expect(presets).toContain(msg.code);
        } else {
          expect(msg.code).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/);
          expect(msg.code).not.toMatch(/[OIL]/);
        }
      }
    }

    expect(manager.getActiveRoomCount()).toBe(12);
    manager.stop();
  });

  test("handles join, max 4 players, case-insensitive codes, character/ready updates, and emotes", () => {
    const manager = new RoomManager({ autoTick: false });
    const s1 = makeSocket("c1");
    const s2 = makeSocket("c2");
    const s3 = makeSocket("c3");
    const s4 = makeSocket("c4");
    const s5 = makeSocket("c5");

    manager.handleMessage(s1, {
      type: "create_room",
      name: "Alice",
      characterId: "cluck",
      mode: "online",
    });
    const firstState = s1.last();
    expect(firstState?.type).toBe("room_state");
    const code = firstState?.type === "room_state" ? firstState.code : "";

    manager.handleMessage(s2, { type: "join_room", code: code.toLowerCase(), name: "Bob", characterId: "tina" });
    manager.handleMessage(s3, { type: "join_room", code, name: "Carol", characterId: "baron" });
    manager.handleMessage(s4, { type: "join_room", code, name: "Dan", characterId: "dj" });
    manager.handleMessage(s5, { type: "join_room", code, name: "Eve", characterId: "cluck" });

    expect(s5.last()).toEqual({ type: "error", message: "Room is full" });

    const s4State = s4.last();
    expect(s4State?.type).toBe("room_state");
    if (s4State?.type === "room_state") {
      expect(s4State.members).toHaveLength(4);
      expect(s4State.youId).toBe("p4");
      expect(s4State.members[0]?.isHost).toBe(true);
    }

    manager.handleMessage(s2, { type: "set_character", characterId: "dj" });
    manager.handleMessage(s2, { type: "set_ready", ready: true });
    const updated = s1.last();
    if (updated?.type === "room_state") {
      const bob = updated.members.find((m) => m.name === "Bob");
      expect(bob?.characterId).toBe("dj");
      expect(bob?.ready).toBe(true);
    }

    manager.handleMessage(s2, { type: "emote", text: "GOBBLE!" });
    expect(s1.last()).toEqual({
      type: "emote",
      playerId: "p2",
      name: "Bob",
      text: "GOBBLE!",
    });

    const listed = manager.listPublicRooms();
    expect(listed).toHaveLength(1);
    expect(listed[0]).toEqual({
      code,
      mode: "online",
      hostName: "Alice",
      playerCount: 4,
      maxPlayers: 4,
      started: false,
    });

    manager.stop();
  });

  test("reassigns host on disconnect and removes empty rooms immediately", () => {
    const manager = new RoomManager({ autoTick: false });
    const s1 = makeSocket("c1");
    const s2 = makeSocket("c2");

    manager.handleMessage(s1, { type: "create_room", name: "Host", characterId: "cluck", mode: "royale" });
    const code = s1.last()?.type === "room_state" ? (s1.last() as Extract<WsServerMessage, { type: "room_state" }>).code : "";
    manager.handleMessage(s2, { type: "join_room", code, name: "Guest", characterId: "tina" });

    manager.handleDisconnect(s1.id);
    const s2Msg = s2.last();
    expect(s2Msg?.type).toBe("room_state");
    if (s2Msg?.type === "room_state") {
      expect(s2Msg.members).toHaveLength(1);
      expect(s2Msg.members[0]?.name).toBe("Guest");
      expect(s2Msg.members[0]?.isHost).toBe(true);
      expect(s2Msg.youId).toBe("p1");
    }

    manager.handleMessage(s2, { type: "leave_room" });
    expect(manager.getActiveRoomCount()).toBe(0);
    expect(manager.listPublicRooms()).toHaveLength(0);
    manager.stop();
  });

  test("only host can start_game, rejects late joins, simulates 60Hz ticks, and accumulates events across 3 ticks into 20Hz snapshots", () => {
    const manager = new RoomManager({ autoTick: false });
    const s1 = makeSocket("c1");
    const s2 = makeSocket("c2");
    const s3 = makeSocket("c3");

    manager.handleMessage(s1, {
      type: "create_room",
      name: "Cluck",
      characterId: "cluck",
      mode: "online",
      chaosModifiers: ["big_head"],
    });
    const code = s1.last()?.type === "room_state" ? (s1.last() as Extract<WsServerMessage, { type: "room_state" }>).code : "";
    manager.handleMessage(s2, { type: "join_room", code, name: "Tina", characterId: "tina" });

    // Non-host cannot start
    manager.handleMessage(s2, { type: "start_game" });
    expect(s2.last()?.type).toBe("error");

    s1.clear();
    s2.clear();
    manager.handleMessage(s1, { type: "start_game" });

    const startedMsg = s1.sent.find((m) => m.type === "game_started");
    expect(startedMsg?.type).toBe("game_started");
    if (startedMsg?.type === "game_started") {
      expect(startedMsg.state.mode).toBe("online");
      expect(startedMsg.state.phase).toBe("act_intro");
      expect(startedMsg.state.players).toHaveLength(2);
      expect(startedMsg.state.chaosModifiers).toEqual(["big_head"]);
    }

    // Late join rejected once started
    manager.handleMessage(s3, { type: "join_room", code, name: "Late", characterId: "baron" });
    expect(s3.last()).toEqual({ type: "error", message: "Game already in progress" });

    // Advance past 1.6s act_intro (102 ticks = 1.7s, divisible by 3)
    for (let i = 0; i < 102; i++) {
      manager.stepRoom(code, FIXED_DT);
    }

    s1.clear();
    s2.clear();

    // Tick 1: P1 fires (emits shoot event)
    manager.handleMessage(s1, {
      type: "input",
      seq: 11,
      input: { ...IDLE_INPUT, dx: 1, fire: true },
    });
    manager.stepRoom(code, FIXED_DT);
    expect(s1.sent.filter((m) => m.type === "snapshot")).toHaveLength(0);

    // Tick 2: P2 dashes (emits dash event)
    manager.handleMessage(s2, {
      type: "input",
      seq: 7,
      input: { ...IDLE_INPUT, dash: true },
    });
    manager.stepRoom(code, FIXED_DT);
    expect(s1.sent.filter((m) => m.type === "snapshot")).toHaveLength(0);

    // Tick 3: Triggers 20Hz snapshot with BOTH tick 1 and tick 2 events accumulated!
    manager.handleMessage(s1, { type: "input", seq: 12, input: { ...IDLE_INPUT, dx: 1 } });
    manager.stepRoom(code, FIXED_DT);

    const s1Snaps = s1.sent.filter((m) => m.type === "snapshot");
    const s2Snaps = s2.sent.filter((m) => m.type === "snapshot");
    expect(s1Snaps).toHaveLength(1);
    expect(s2Snaps).toHaveLength(1);

    if (s1Snaps[0]?.type === "snapshot" && s2Snaps[0]?.type === "snapshot") {
      expect(s1Snaps[0].ackSeq).toBe(12);
      expect(s2Snaps[0].ackSeq).toBe(7);
      const eventTypes = s1Snaps[0].state.events.map((e) => e.type);
      expect(eventTypes).toContain("shoot");
      expect(eventTypes).toContain("dash");
    }

    manager.stop();
  });

  test("allows host to start solo (1 player) in a room and prunes rooms idle >5 minutes", () => {
    let clock = 1_000_000;
    const manager = new RoomManager({
      autoTick: false,
      idleTimeoutMs: 5 * 60 * 1000,
      now: () => clock,
    });
    const s1 = makeSocket("solo_1");
    manager.handleMessage(s1, { type: "create_room", name: "Solo", characterId: "baron", mode: "online" });
    manager.handleMessage(s1, { type: "start_game" });
    expect(s1.sent.some((m) => m.type === "game_started")).toBe(true);
    expect(manager.getActiveRoomCount()).toBe(1);

    clock += 5 * 60 * 1000 + 1;
    manager.pruneIdleRooms(clock);
    expect(manager.getActiveRoomCount()).toBe(0);
    manager.stop();
  });
});

describe("createWsRoomClient", () => {
  test("dispatches server messages, ignores malformed JSON, and queues lobby messages until open", () => {
    const sentPayloads: string[] = [];
    let instance: FakeWebSocket | null = null;

    class FakeWebSocket {
      static readonly CONNECTING = 0;
      static readonly OPEN = 1;
      static readonly CLOSING = 2;
      static readonly CLOSED = 3;
      readyState = FakeWebSocket.CONNECTING;
      listeners = new Map<string, Array<(ev: unknown) => void>>();

      constructor(public url: string) {
        instance = this;
      }

      addEventListener(type: string, fn: (ev: unknown) => void) {
        const list = this.listeners.get(type) ?? [];
        list.push(fn);
        this.listeners.set(type, list);
      }

      emit(type: string, ev: unknown = {}) {
        for (const fn of this.listeners.get(type) ?? []) fn(ev);
      }

      send(data: string) {
        sentPayloads.push(data);
      }

      close() {
        this.readyState = FakeWebSocket.CLOSED;
        this.emit("close");
      }
    }

    let opened = false;
    let closed = false;
    let roomCode = "";
    let lastError = "";
    let lastEmote = "";

    const client = createWsRoomClient(
      {
        onOpen: () => { opened = true; },
        onClose: () => { closed = true; },
        onRoomState: (msg) => { roomCode = msg.code; },
        onEmote: (msg) => { lastEmote = msg.text; },
        onError: (msg) => { lastError = msg; },
      },
      {
        url: "ws://localhost:3000/ws",
        WebSocketImpl: FakeWebSocket as unknown as typeof WebSocket,
      },
    );

    // Safe no-op before connect
    client.sendInput(1, IDLE_INPUT);
    expect(client.isConnected()).toBe(false);

    client.connect();
    // Queued while CONNECTING
    client.createRoom("Cluck", "cluck", "online");
    expect(sentPayloads).toHaveLength(0);

    // Open flushes queued command
    instance!.readyState = FakeWebSocket.OPEN;
    instance!.emit("open");
    expect(opened).toBe(true);
    expect(client.isConnected()).toBe(true);
    expect(sentPayloads).toHaveLength(1);
    expect(JSON.parse(sentPayloads[0]!).type).toBe("create_room");

    // Handles valid messages + malformed JSON without throwing
    instance!.emit("message", { data: "{not valid json" });
    instance!.emit("message", {
      data: JSON.stringify({
        type: "room_state",
        code: "GRAV",
        mode: "online",
        started: false,
        youId: "p1",
        members: [],
      }),
    });
    instance!.emit("message", {
      data: JSON.stringify({ type: "emote", playerId: "p1", name: "Cluck", text: "GOBBLE!" }),
    });
    instance!.emit("message", {
      data: JSON.stringify({ type: "error", message: "Room is full" }),
    });

    expect(roomCode).toBe("GRAV");
    expect(lastEmote).toBe("GOBBLE!");
    expect(lastError).toBe("Room is full");

    client.disconnect();
    expect(closed).toBe(true);
    expect(client.isConnected()).toBe(false);
  });
});
