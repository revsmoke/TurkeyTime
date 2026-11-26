import type {
  ChaosModifierId,
  PlayerInput,
  TurkeyCharacterId,
  WsClientMessage,
  WsServerMessage,
} from "../../shared/types";
import type { WsRoomCallbacks, WsRoomClient } from "../contracts";

export interface WsRoomClientOptions {
  url?: string;
  WebSocketImpl?: typeof WebSocket;
}

const MAX_QUEUED_MESSAGES = 16;

function resolveDefaultWsUrl(): string {
  const proto = location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${location.host}/ws`;
}

export function createWsRoomClient(
  callbacks: WsRoomCallbacks,
  options: WsRoomClientOptions = {},
): WsRoomClient {
  let ws: WebSocket | null = null;
  let connected = false;
  const queue: string[] = [];

  const getWsCtor = (): typeof WebSocket => options.WebSocketImpl ?? WebSocket;

  const dispatchServerMessage = (raw: string): void => {
    let msg: WsServerMessage;
    try {
      msg = JSON.parse(raw) as WsServerMessage;
    } catch {
      return;
    }
    if (!msg || typeof msg !== "object" || typeof msg.type !== "string") return;

    try {
      switch (msg.type) {
        case "room_state":
          callbacks.onRoomState?.({
            code: msg.code,
            mode: msg.mode,
            started: msg.started,
            youId: msg.youId,
            members: msg.members,
          });
          break;
        case "game_started":
          callbacks.onGameStarted?.({ code: msg.code, state: msg.state });
          break;
        case "snapshot":
          callbacks.onSnapshot?.({ ackSeq: msg.ackSeq, state: msg.state });
          break;
        case "emote":
          callbacks.onEmote?.({ playerId: msg.playerId, name: msg.name, text: msg.text });
          break;
        case "error":
          callbacks.onError?.(msg.message);
          break;
        case "welcome":
        case "pong":
          break;
      }
    } catch {
      // Never propagate uncaught callback exceptions from WS event handlers
    }
  };

  const sendMessage = (msg: WsClientMessage, allowQueue: boolean): void => {
    let encoded: string;
    try {
      encoded = JSON.stringify(msg);
    } catch {
      return;
    }

    const WsCtor = getWsCtor();
    if (ws && ws.readyState === WsCtor.OPEN) {
      try {
        ws.send(encoded);
      } catch {
        // Ignore transient send errors
      }
      return;
    }

    if (allowQueue && ws && ws.readyState === WsCtor.CONNECTING) {
      if (queue.length < MAX_QUEUED_MESSAGES) {
        queue.push(encoded);
      }
    }
  };

  const connect = (): void => {
    const WsCtor = getWsCtor();
    if (ws && (ws.readyState === WsCtor.OPEN || ws.readyState === WsCtor.CONNECTING)) {
      return;
    }

    let socket: WebSocket;
    try {
      const targetUrl = options.url ?? resolveDefaultWsUrl();
      socket = new WsCtor(targetUrl);
    } catch {
      callbacks.onError?.("Failed to open WebSocket connection");
      return;
    }

    ws = socket;

    socket.addEventListener("open", () => {
      if (ws !== socket) return;
      connected = true;
      while (queue.length > 0 && socket.readyState === WsCtor.OPEN) {
        const next = queue.shift();
        if (next) {
          try {
            socket.send(next);
          } catch {
            break;
          }
        }
      }
      callbacks.onOpen?.();
    });

    socket.addEventListener("message", (event) => {
      if (ws !== socket) return;
      dispatchServerMessage(String(event.data));
    });

    socket.addEventListener("error", () => {
      if (ws !== socket) return;
      callbacks.onError?.("WebSocket connection error");
    });

    socket.addEventListener("close", () => {
      if (ws !== socket) return;
      connected = false;
      queue.length = 0;
      ws = null;
      callbacks.onClose?.();
    });
  };

  const disconnect = (): void => {
    queue.length = 0;
    connected = false;
    const current = ws;
    if (!current) return;
    try {
      current.close();
    } catch {
      // Ignore close errors
    }
    ws = null;
  };

  const isConnected = (): boolean => {
    const WsCtor = getWsCtor();
    return connected && ws !== null && ws.readyState === WsCtor.OPEN;
  };

  return {
    connect,
    disconnect,
    isConnected,
    createRoom(
      name: string,
      characterId: TurkeyCharacterId,
      mode: "online" | "royale",
      chaosModifiers?: ChaosModifierId[],
    ) {
      sendMessage({ type: "create_room", name, characterId, mode, chaosModifiers }, true);
    },
    joinRoom(code: string, name: string, characterId: TurkeyCharacterId) {
      sendMessage({ type: "join_room", code, name, characterId }, true);
    },
    setCharacter(characterId: TurkeyCharacterId) {
      sendMessage({ type: "set_character", characterId }, true);
    },
    setReady(ready: boolean) {
      sendMessage({ type: "set_ready", ready }, true);
    },
    startGame() {
      sendMessage({ type: "start_game" }, true);
    },
    sendInput(seq: number, input: PlayerInput) {
      sendMessage({ type: "input", seq, input }, false);
    },
    sendEmote(text: string) {
      sendMessage({ type: "emote", text }, false);
    },
    leaveRoom() {
      sendMessage({ type: "leave_room" }, true);
    },
  };
}
