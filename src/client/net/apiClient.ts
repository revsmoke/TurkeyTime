import type {
  HealthResponse,
  LanInfoResponse,
  NewScoreInput,
  RoomSummary,
  ScoreCreateResponse,
  ScoreEntry,
  ScoreFilterMode,
  ScoresListResponse,
  WsServerMessage,
} from "../../shared/types";

export async function fetchHealth(): Promise<HealthResponse> {
  const res = await fetch("/api/health", { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Health check failed (${res.status})`);
  }
  return (await res.json()) as HealthResponse;
}

export async function fetchScores(
  mode: ScoreFilterMode = "all",
  limit = 5,
): Promise<ScoreEntry[]> {
  const params = new URLSearchParams({ mode, limit: String(limit) });
  const res = await fetch(`/api/scores?${params.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Scores fetch failed (${res.status})`);
  }
  const data = (await res.json()) as ScoresListResponse;
  return data.scores;
}

export async function submitScore(
  input: NewScoreInput,
): Promise<ScoreCreateResponse> {
  const res = await fetch("/api/scores", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new Error(`Score submit failed (${res.status})`);
  }
  return (await res.json()) as ScoreCreateResponse;
}

export async function fetchLanInfo(): Promise<LanInfoResponse> {
  const res = await fetch("/api/lan-info", { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`LAN info failed (${res.status})`);
  }
  return (await res.json()) as LanInfoResponse;
}

export async function fetchRooms(): Promise<RoomSummary[]> {
  const res = await fetch("/api/rooms", { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Rooms fetch failed (${res.status})`);
  }
  const data = (await res.json()) as { rooms: RoomSummary[] };
  return data.rooms;
}

export interface WsPingUpdate {
  connected: boolean;
  rttMs?: number;
  label: string;
}

export function connectWsPing(
  onUpdate: (status: WsPingUpdate) => void,
): () => void {
  const proto = location.protocol === "https:" ? "wss:" : "ws:";
  const ws = new WebSocket(`${proto}//${location.host}/ws`);
  let intervalId: number | null = null;

  const sendPing = () => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "ping", ts: Date.now() }));
    }
  };

  ws.addEventListener("open", () => {
    onUpdate({ connected: true, label: "WS: live (pinging...)" });
    sendPing();
    intervalId = window.setInterval(sendPing, 5000);
  });

  ws.addEventListener("message", (event) => {
    try {
      const msg = JSON.parse(String(event.data)) as WsServerMessage;
      if (msg.type === "pong") {
        const rtt = Math.max(0, Date.now() - msg.ts);
        onUpdate({
          connected: true,
          rttMs: rtt,
          label: `WS: live · ${rtt}ms pong`,
        });
      }
    } catch {
      // Ignore malformed frames
    }
  });

  ws.addEventListener("error", () => {
    onUpdate({ connected: false, label: "WS: link interrupted" });
  });

  ws.addEventListener("close", () => {
    if (intervalId !== null) window.clearInterval(intervalId);
    onUpdate({ connected: false, label: "WS: disconnected" });
  });

  return () => {
    if (intervalId !== null) window.clearInterval(intervalId);
    ws.close();
  };
}
