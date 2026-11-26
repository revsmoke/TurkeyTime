import { resolve, sep } from "node:path";
import type { ServerWebSocket } from "bun";
import type { WsClientMessage, WsServerMessage } from "../shared/types";
import { SqliteScoreRepository, type ScoreRepository } from "./db";
import { RoomManager, type RoomSocket } from "./roomManager";
import { handleApiRequest } from "./routes";

const ROOT_DIR = resolve(import.meta.dir, "../..");
const PUBLIC_DIR = resolve(ROOT_DIR, "public");
const DIST_DIR = resolve(ROOT_DIR, "dist");

export interface CreateServerOptions {
  port?: number;
  hostname?: string;
  dbPath?: string;
  repo?: ScoreRepository;
}

export interface ServerHandle {
  server: ReturnType<typeof Bun.serve<WsClientData>>;
  port: number;
  repo: ScoreRepository;
  roomManager: RoomManager;
  wsHandler: {
    open: (ws: ServerWebSocket<WsClientData>) => void;
    message: (ws: ServerWebSocket<WsClientData>, raw: string | Buffer) => void;
    close: (ws: ServerWebSocket<WsClientData>) => void;
  };
  stop: () => void;
}

interface WsClientData {
  id?: string;
  connectedAt: number;
}

function safeResolve(baseDir: string, relativePath: string): string | null {
  const cleaned = relativePath.replace(/^\/+/, "");
  const full = resolve(baseDir, cleaned);
  if (full !== baseDir && !full.startsWith(baseDir + sep)) {
    return null;
  }
  return full;
}

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#F4A236" stroke="#1A100C" stroke-width="4"/><circle cx="32" cy="38" r="16" fill="#6B3A24" stroke="#1A100C" stroke-width="3"/><circle cx="32" cy="24" r="10" fill="#7C4527" stroke="#1A100C" stroke-width="3"/><polygon points="28,25 36,25 32,33" fill="#FFE87C" stroke="#1A100C" stroke-width="2"/><ellipse cx="35" cy="31" rx="3" ry="5" fill="#C92A3E" stroke="#1A100C" stroke-width="2"/></svg>`;

async function serveFileIfExists(filePath: string, cacheable = false): Promise<Response | null> {
  const file = Bun.file(filePath);
  if (!(await file.exists())) {
    return null;
  }
  const bytes = await file.arrayBuffer();
  return new Response(bytes, {
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": cacheable ? "public, max-age=3600" : "no-store",
    },
  });
}

export function processWsMessage(raw: string): WsServerMessage {
  try {
    const parsed = JSON.parse(raw) as Partial<WsClientMessage>;
    if (parsed.type === "ping" && typeof parsed.ts === "number") {
      return {
        type: "pong",
        ts: parsed.ts,
        serverTime: Date.now(),
      };
    }
    return {
      type: "error",
      message: "Unsupported message type",
    };
  } catch {
    return {
      type: "error",
      message: "Invalid JSON WebSocket frame",
    };
  }
}

function sendWs(ws: ServerWebSocket<WsClientData>, message: WsServerMessage): void {
  ws.send(JSON.stringify(message));
}

export function createServer(options: CreateServerOptions = {}): ServerHandle {
  const startedAt = Date.now();
  const repo = options.repo ?? new SqliteScoreRepository(options.dbPath);
  const ownsRepo = !options.repo;
  const roomManager = new RoomManager();
  const socketMap = new WeakMap<ServerWebSocket<WsClientData>, RoomSocket>();
  let nextClientSeq = 1;

  const getRoomSocket = (ws: ServerWebSocket<WsClientData>): RoomSocket => {
    let sock = socketMap.get(ws);
    if (!sock) {
      const id = ws.data?.id ?? `c_${nextClientSeq++}`;
      sock = {
        id,
        send: (payload: string) => ws.send(payload),
      };
      socketMap.set(ws, sock);
    }
    return sock;
  };

  const wsHandler = {
    open(ws: ServerWebSocket<WsClientData>) {
      const sock = getRoomSocket(ws);
      sendWs(ws, {
        type: "welcome",
        serverTime: Date.now(),
        pass: 2,
        clientId: sock.id,
      });
    },

    message(ws: ServerWebSocket<WsClientData>, raw: string | Buffer) {
      const sock = getRoomSocket(ws);
      let parsed: Partial<WsClientMessage>;
      try {
        parsed = JSON.parse(String(raw)) as Partial<WsClientMessage>;
      } catch {
        sendWs(ws, { type: "error", message: "Invalid JSON WebSocket frame" });
        return;
      }

      if (!parsed || typeof parsed !== "object" || typeof parsed.type !== "string") {
        sendWs(ws, { type: "error", message: "Unsupported message type" });
        return;
      }

      if (parsed.type === "ping" && typeof parsed.ts === "number") {
        sendWs(ws, { type: "pong", ts: parsed.ts, serverTime: Date.now() });
        return;
      }

      roomManager.handleMessage(sock, parsed as WsClientMessage);
    },

    close(ws: ServerWebSocket<WsClientData>) {
      const sock = socketMap.get(ws);
      if (sock) {
        roomManager.handleDisconnect(sock.id);
      }
    },
  };

  const server: ReturnType<typeof Bun.serve<WsClientData>> = Bun.serve<WsClientData>({
    port: options.port ?? (Number(process.env.PORT) || 3000),
    hostname: options.hostname ?? "0.0.0.0",

    async fetch(req, srv) {
      const activeServer = srv ?? server;
      const url = new URL(req.url);

      if (url.pathname === "/ws") {
        const upgraded = activeServer?.upgrade(req, {
          data: { id: `c_${nextClientSeq++}`, connectedAt: Date.now() },
        });
        if (upgraded) return undefined;
        return new Response("WebSocket upgrade required", { status: 426 });
      }

      if (url.pathname.startsWith("/api/")) {
        return handleApiRequest(req, url, {
          repo,
          startedAt,
          getPort: () => activeServer?.port ?? 0,
          getActiveRooms: () => roomManager.getActiveRoomCount(),
          listRooms: () => roomManager.listPublicRooms(),
        });
      }

      if (
        url.pathname === "/vertical-slice-dashboard.html" ||
        url.pathname === "/vertical-slice-dashboard.json"
      ) {
        const target = resolve(ROOT_DIR, url.pathname.slice(1));
        const res = await serveFileIfExists(target);
        if (res) return res;
      }

      if (url.pathname.startsWith("/dist/")) {
        const rel = url.pathname.slice("/dist/".length);
        const target = safeResolve(DIST_DIR, rel);
        if (target) {
          const res = await serveFileIfExists(target);
          if (res) return res;
        }
        return new Response("Asset not found", { status: 404 });
      }

      if (url.pathname === "/favicon.ico") {
        return new Response(FAVICON_SVG, {
          headers: {
            "Content-Type": "image/svg+xml; charset=utf-8",
            "Cache-Control": "public, max-age=86400",
          },
        });
      }

      const publicPath = url.pathname === "/" ? "index.html" : url.pathname;
      const target = safeResolve(PUBLIC_DIR, publicPath);
      if (target) {
        const res = await serveFileIfExists(target, url.pathname.startsWith("/assets/"));
        if (res) return res;
      }

      return new Response("Not Found", { status: 404 });
    },

    websocket: wsHandler,
  });

  const resolvedPort = server.port ?? 0;

  return {
    server,
    port: resolvedPort,
    repo,
    roomManager,
    wsHandler,
    stop: () => {
      roomManager.stop();
      server.stop(true);
      if (ownsRepo) {
        repo.close();
      }
    },
  };
}

if (import.meta.main) {
  const handle = createServer({
    port: Number(process.env.PORT) || 3000,
    hostname: "0.0.0.0",
    dbPath: resolve(ROOT_DIR, "data/turkeytime.sqlite"),
  });
  console.log(`TURKEY TIME server live on http://0.0.0.0:${handle.port}`);
}
