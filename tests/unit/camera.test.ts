import { describe, expect, test } from "bun:test";
import {
  ARENA_BOUNDS,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from "../../src/shared/constants";
import { createInitialState } from "../../src/shared/engine";
import { distSq } from "../../src/shared/physics";
import { computeCameraTarget, stepCamera } from "../../src/client/render/camera";

describe("Expanded Kitchen World & Smooth Camera", () => {
  test("world arena is expanded to 1920x1080 with >2x playable floor area while stage viewport stays 1280x720", () => {
    expect(STAGE_WIDTH).toBe(1280);
    expect(STAGE_HEIGHT).toBe(720);
    expect(WORLD_WIDTH).toBe(1920);
    expect(WORLD_HEIGHT).toBe(1080);

    const playableW = ARENA_BOUNDS.maxX - ARENA_BOUNDS.minX;
    const playableH = ARENA_BOUNDS.maxY - ARENA_BOUNDS.minY;
    expect(playableW * playableH).toBeGreaterThan(1_000_000);
  });

  test("Act 1 Wave 1 starts approachable: 3 enemies spawned far from player, 0 instant drop hazards, and spawn grace i-frames", () => {
    const state = createInitialState({ startAct: 1, skipIntro: true, seed: 42 });
    const p = state.players[0]!;

    expect(state.enemies.length).toBe(3);
    expect(state.hazards.length).toBe(0);
    expect(p.invulnTimer).toBeGreaterThanOrEqual(1.4);

    for (const e of state.enemies) {
      expect(Math.sqrt(distSq(p.x, p.y, e.x, e.y))).toBeGreaterThanOrEqual(340);
    }
  });

  test("camera centers on local player and clamps cleanly to world boundaries", () => {
    const state = createInitialState({ startAct: 1, skipIntro: true });
    const p = state.players[0]!;

    // Center of world -> camera centered at (320, 180)
    const mid = computeCameraTarget(state, p.id);
    expect(mid.x).toBeCloseTo((WORLD_WIDTH - STAGE_WIDTH) / 2, 1);
    expect(mid.y).toBeCloseTo((WORLD_HEIGHT - STAGE_HEIGHT) / 2, 1);

    // Top-left corner -> clamps to (0, 0)
    p.x = ARENA_BOUNDS.minX;
    p.y = ARENA_BOUNDS.minY;
    expect(computeCameraTarget(state, p.id)).toEqual({ x: 0, y: 0 });

    // Bottom-right corner -> clamps to (WORLD_WIDTH - STAGE_WIDTH, WORLD_HEIGHT - STAGE_HEIGHT)
    p.x = ARENA_BOUNDS.maxX;
    p.y = ARENA_BOUNDS.maxY;
    expect(computeCameraTarget(state, p.id)).toEqual({
      x: WORLD_WIDTH - STAGE_WIDTH,
      y: WORLD_HEIGHT - STAGE_HEIGHT,
    });

    const stepped = stepCamera({ x: 0, y: 0 }, { x: 640, y: 360 }, 1 / 60);
    expect(stepped.x).toBeGreaterThan(0);
    expect(stepped.x).toBeLessThan(640);
  });
});
