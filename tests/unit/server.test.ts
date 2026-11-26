import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { ServerWebSocket } from "bun";
import { createServer, type ServerHandle } from "../../src/server/index";
import type {
  HealthResponse,
  LanInfoResponse,
  RoomSummary,
  ScoreCreateResponse,
  ScoresListResponse,
  WsServerMessage,
} from "../../src/shared/types";

describe("TurkeyTime Server (HTTP + WS)", () => {
  let handle: ServerHandle;
  let baseUrl: string;

  beforeAll(() => {
    handle = createServer({ port: 0, dbPath: ":memory:" });
    baseUrl = `http://127.0.0.1:${handle.port}`;
  });

  afterAll(() => {
    handle.stop();
  });

  const dispatch = (path: string, init?: RequestInit) =>
    handle.server.fetch(new Request(`${baseUrl}${path}`, init));

  test("GET /api/health returns 200 with ok and dbOk true", async () => {
    const res = await dispatch("/api/health");
    expect(res.status).toBe(200);
    const body = (await res.json()) as HealthResponse;
    expect(body.ok).toBe(true);
    expect(body.dbOk).toBe(true);
    expect(typeof body.uptimeMs).toBe("number");
    expect(body.activeRooms).toBe(0);
  });

  test("GET /api/scores returns seeded rows", async () => {
    const res = await dispatch("/api/scores");
    expect(res.status).toBe(200);
    const body = (await res.json()) as ScoresListResponse;
    expect(body.scores.length).toBeGreaterThanOrEqual(3);
    expect(body.scores[0]?.playerNames).toBe("CLUCK");
    expect(body.scores[0]?.score).toBe(12450);
  });

  test("POST /api/scores validates payload and persists valid score", async () => {
    const badRes = await dispatch("/api/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerNames: "", score: -50 }),
    });
    expect(badRes.status).toBe(400);

    const goodRes = await dispatch("/api/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        playerNames: "REBEL-P1",
        mode: "solo",
        score: 14100,
        actReached: 3,
        maxCombo: 16,
        chaosModifiers: ["extra-gravy"],
      }),
    });
    expect(goodRes.status).toBe(201);
    const created = (await goodRes.json()) as ScoreCreateResponse;
    expect(created.rank).toBe(1);
    expect(created.entry.playerNames).toBe("REBEL-P1");

    const listRes = await dispatch("/api/scores?limit=1");
    const listBody = (await listRes.json()) as ScoresListResponse;
    expect(listBody.scores[0]?.playerNames).toBe("REBEL-P1");
    expect(listBody.scores[0]?.score).toBe(14100);
  });

  test("GET /api/lan-info returns IP, port, and shareable URL", async () => {
    const res = await dispatch("/api/lan-info");
    expect(res.status).toBe(200);
    const body = (await res.json()) as LanInfoResponse;
    expect(typeof body.ip).toBe("string");
    expect(body.ip.length).toBeGreaterThan(0);
    expect(body.port).toBe(handle.port);
    expect(body.url).toContain(`:${handle.port}`);
  });

  test("WebSocket /ws enforces upgrade and responds to ping with pong", async () => {
    const plainRes = await dispatch("/ws");
    expect(plainRes.status).toBe(426);

    const sent: WsServerMessage[] = [];
    const mockWs = {
      send(payload: string) {
        sent.push(JSON.parse(payload) as WsServerMessage);
      },
    } as unknown as ServerWebSocket<{ connectedAt: number }>;

    handle.wsHandler.open(mockWs);
    handle.wsHandler.message(mockWs, JSON.stringify({ type: "ping", ts: 424242 }));

    expect(sent[0]?.type).toBe("welcome");
    if (sent[0]?.type === "welcome") {
      expect(typeof sent[0].clientId).toBe("string");
      expect(sent[0].clientId?.length).toBeGreaterThan(0);
    }
    expect(sent[1]?.type).toBe("pong");
    if (sent[1]?.type === "pong") {
      expect(sent[1].ts).toBe(424242);
      expect(typeof sent[1].serverTime).toBe("number");
    }
  });

  test("GET /api/rooms lists active WS rooms and updates /api/health activeRooms", async () => {
    const emptyRes = await dispatch("/api/rooms");
    expect(emptyRes.status).toBe(200);
    const emptyBody = (await emptyRes.json()) as { rooms: RoomSummary[] };
    expect(emptyBody.rooms).toEqual([]);

    const sent: WsServerMessage[] = [];
    const mockWs = {
      send(payload: string) {
        sent.push(JSON.parse(payload) as WsServerMessage);
      },
    } as unknown as ServerWebSocket<{ id?: string; connectedAt: number }>;

    handle.wsHandler.open(mockWs);
    handle.wsHandler.message(
      mockWs,
      JSON.stringify({
        type: "create_room",
        name: "Captain",
        characterId: "cluck",
        mode: "online",
      }),
    );

    const roomsRes = await dispatch("/api/rooms");
    expect(roomsRes.status).toBe(200);
    const roomsBody = (await roomsRes.json()) as { rooms: RoomSummary[] };
    expect(roomsBody.rooms).toHaveLength(1);
    expect(roomsBody.rooms[0]?.hostName).toBe("Captain");
    expect(roomsBody.rooms[0]?.playerCount).toBe(1);

    const healthRes = await dispatch("/api/health");
    const healthBody = (await healthRes.json()) as HealthResponse;
    expect(healthBody.activeRooms).toBe(1);

    handle.wsHandler.close(mockWs);
    const afterRes = await dispatch("/api/rooms");
    const afterBody = (await afterRes.json()) as { rooms: RoomSummary[] };
    expect(afterBody.rooms).toEqual([]);
  });

  test("serves static HTML, CSS, built client bundle, and vertical slice dashboard", async () => {
    const indexRes = await dispatch("/");
    expect(indexRes.status).toBe(200);
    expect(await indexRes.text()).toContain("TURKEY TIME!");

    const cssRes = await dispatch("/styles.css");
    expect(cssRes.status).toBe(200);

    const jsRes = await dispatch("/dist/client.js");
    expect(jsRes.status).toBe(200);

    const vsdHtml = await dispatch("/vertical-slice-dashboard.html");
    expect(vsdHtml.status).toBe(200);
    expect(await vsdHtml.text()).toContain("./vertical-slice-dashboard.json");

    const vsdJson = await dispatch("/vertical-slice-dashboard.json");
    expect(vsdJson.status).toBe(200);
    const parsed = (await vsdJson.json()) as { projectName: string };
    expect(parsed.projectName).toBe("TURKEY TIME");
  });
});
