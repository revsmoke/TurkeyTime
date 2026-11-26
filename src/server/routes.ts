import { networkInterfaces } from "node:os";
import type {
  GameMode,
  HealthResponse,
  LanInfoResponse,
  NewScoreInput,
  RoomSummary,
  ScoreFilterMode,
  ScoresListResponse,
} from "../shared/types";
import type { ScoreRepository } from "./db";

export interface RouteContext {
  repo: ScoreRepository;
  startedAt: number;
  getPort: () => number;
  getActiveRooms: () => number;
  listRooms: () => RoomSummary[];
}

const VALID_MODES = new Set<GameMode>(["solo", "local2p", "online"]);

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export async function detectPublicTunnelUrl(): Promise<string | undefined> {
  const envUrl = process.env.PUBLIC_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl.replace(/\/+$/, "");
  }
  try {
    const res = await fetch("http://127.0.0.1:4040/api/tunnels", {
      signal: AbortSignal.timeout(200),
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as {
      tunnels?: Array<{ public_url?: string; proto?: string }>;
    };
    const tunnels = data.tunnels ?? [];
    const httpsTunnel = tunnels.find((t) => typeof t.public_url === "string" && t.public_url.startsWith("https://"));
    const fallback = tunnels.find((t) => typeof t.public_url === "string" && t.public_url.startsWith("http"));
    return (httpsTunnel?.public_url ?? fallback?.public_url)?.replace(/\/+$/, "");
  } catch {
    return undefined;
  }
}

export function detectLanIpv4(): string {
  const nets = networkInterfaces();
  for (const entries of Object.values(nets)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === "IPv4" && !info.internal) {
        return info.address;
      }
    }
  }
  return "127.0.0.1";
}

function parseScoreFilter(raw: string | null): ScoreFilterMode {
  if (raw === "solo" || raw === "local2p" || raw === "online") {
    return raw;
  }
  return "all";
}

function validateNewScore(body: unknown): NewScoreInput | string {
  if (!body || typeof body !== "object") {
    return "Request body must be a JSON object";
  }

  const data = body as Record<string, unknown>;
  const playerNames =
    typeof data.playerNames === "string" ? data.playerNames.trim() : "";
  if (playerNames.length === 0 || playerNames.length > 48) {
    return "playerNames must be a non-empty string (max 48 chars)";
  }

  const modeRaw = typeof data.mode === "string" ? data.mode : "solo";
  if (!VALID_MODES.has(modeRaw as GameMode)) {
    return "mode must be 'solo', 'local2p', or 'online'";
  }

  if (typeof data.score !== "number" || !Number.isFinite(data.score) || data.score < 0 || data.score > 10_000_000) {
    return "score must be a finite number between 0 and 10,000,000";
  }
  const score = data.score;

  if (data.actReached !== undefined && typeof data.actReached !== "number") {
    return "actReached must be a number between 1 and 99";
  }
  const actReached = data.actReached ?? 1;
  if (!Number.isFinite(actReached) || actReached < 1 || actReached > 99) {
    return "actReached must be between 1 and 99";
  }

  if (data.maxCombo !== undefined && typeof data.maxCombo !== "number") {
    return "maxCombo must be a number between 0 and 9999";
  }
  const maxCombo = data.maxCombo ?? 1;
  if (!Number.isFinite(maxCombo) || maxCombo < 0 || maxCombo > 9999) {
    return "maxCombo must be between 0 and 9999";
  }

  const rawModifiers = data.chaosModifiers ?? [];
  if (
    !Array.isArray(rawModifiers) ||
    !rawModifiers.every((item) => typeof item === "string" && item.length <= 32)
  ) {
    return "chaosModifiers must be an array of short strings";
  }

  return {
    playerNames,
    mode: modeRaw as GameMode,
    score: Math.floor(score),
    actReached: Math.floor(actReached),
    maxCombo: Math.floor(maxCombo),
    chaosModifiers: rawModifiers.slice(0, 8),
  };
}

export async function handleApiRequest(
  req: Request,
  url: URL,
  ctx: RouteContext,
): Promise<Response> {
  if (url.pathname === "/api/health" && req.method === "GET") {
    const dbOk = ctx.repo.ping();
    const payload: HealthResponse = {
      ok: dbOk,
      uptimeMs: Math.max(0, Math.floor(Date.now() - ctx.startedAt)),
      activeRooms: ctx.getActiveRooms(),
      dbOk,
    };
    return jsonResponse(payload, dbOk ? 200 : 503);
  }

  if (url.pathname === "/api/scores" && req.method === "GET") {
    const mode = parseScoreFilter(url.searchParams.get("mode"));
    const rawLimit = url.searchParams.get("limit")?.trim() ?? "";
    const parsedLimit = rawLimit === "" ? 10 : Number(rawLimit);
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : 10;
    try {
      const payload: ScoresListResponse = {
        scores: ctx.repo.getTopScores({ mode, limit }),
      };
      return jsonResponse(payload, 200);
    } catch {
      return jsonResponse({ error: "Database unavailable" }, 503);
    }
  }

  if (url.pathname === "/api/scores" && req.method === "POST") {
    let parsed: unknown;
    try {
      parsed = await req.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON payload" }, 400);
    }

    const validated = validateNewScore(parsed);
    if (typeof validated === "string") {
      return jsonResponse({ error: validated }, 400);
    }

    try {
      const created = ctx.repo.addScore(validated);
      return jsonResponse(created, 201);
    } catch {
      return jsonResponse({ error: "Failed to persist score" }, 503);
    }
  }

  if (url.pathname === "/api/lan-info" && req.method === "GET") {
    const ip = detectLanIpv4();
    const port = ctx.getPort();
    const publicUrl = await detectPublicTunnelUrl();
    const payload: LanInfoResponse = {
      ip,
      port,
      url: `http://${ip}:${port}`,
      ...(publicUrl ? { publicUrl } : {}),
    };
    return jsonResponse(payload, 200);
  }

  if (url.pathname === "/api/rooms" && req.method === "GET") {
    return jsonResponse({ rooms: ctx.listRooms() }, 200);
  }

  return jsonResponse({ error: "Not found" }, 404);
}
