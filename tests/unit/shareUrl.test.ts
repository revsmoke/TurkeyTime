import { describe, expect, test } from "bun:test";
import { parseJoinCodeFromSearch, resolveInviteUrl } from "../../src/client/net/shareUrl";

describe("shareUrl helpers", () => {
  test("prefers live public browser origin (ngrok/tailscale/cloud) and appends ?join=CODE", () => {
    const res = resolveInviteUrl({
      currentOrigin: "https://turkey-party.ngrok-free.app",
      hostname: "turkey-party.ngrok-free.app",
      lanUrl: "http://192.168.8.157:3000",
      publicUrl: "https://other.ngrok-free.app",
      roomCode: "GRAV",
    });
    expect(res.label).toBe("INVITE");
    expect(res.url).toBe("https://turkey-party.ngrok-free.app/?join=GRAV");
  });

  test("uses server-detected ngrok publicUrl when host is playing on localhost", () => {
    const res = resolveInviteUrl({
      currentOrigin: "http://localhost:3000",
      hostname: "localhost",
      lanUrl: "http://192.168.8.157:3000",
      publicUrl: "https://gobble-feast.ngrok-free.app",
      roomCode: "YAMS",
    });
    expect(res.label).toBe("PUBLIC");
    expect(res.url).toBe("https://gobble-feast.ngrok-free.app/?join=YAMS");
  });

  test("falls back to Wi-Fi LAN URL when on localhost with no active tunnel", () => {
    const res = resolveInviteUrl({
      currentOrigin: "http://127.0.0.1:3000",
      hostname: "127.0.0.1",
      lanUrl: "http://192.168.8.157:3000",
      roomCode: "BAST",
    });
    expect(res.label).toBe("LAN");
    expect(res.url).toBe("http://192.168.8.157:3000/?join=BAST");
  });

  test("parseJoinCodeFromSearch extracts valid 4-char uppercase code and ignores invalid values", () => {
    expect(parseJoinCodeFromSearch("?join=grav")).toBe("GRAV");
    expect(parseJoinCodeFromSearch("?foo=1&join=YAMS")).toBe("YAMS");
    expect(parseJoinCodeFromSearch("?join=TOO_LONG")).toBeNull();
    expect(parseJoinCodeFromSearch("")).toBeNull();
  });
});
