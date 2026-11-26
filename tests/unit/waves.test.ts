import { describe, expect, test } from "bun:test";
import { ARENA_BOUNDS, BOSS_QUIPS, STAGE_WIDTH } from "../../src/shared/constants";
import { createInitialState } from "../../src/shared/engine";
import {
  circleOverlap,
  clampToArena,
  distSq,
  findSmartAimAngle,
  nextRand,
  normalize,
  updateSquashSpring,
} from "../../src/shared/physics";
import { addScore, createEnemy, maybeDropPowerUp, spawnWave } from "../../src/shared/waves";

describe("Physics & Deterministic PRNG", () => {
  test("nextRand is deterministic for identical seeds and returns [0, 1)", () => {
    const a = createInitialState({ seed: 1337, skipIntro: true });
    const b = createInitialState({ seed: 1337, skipIntro: true });
    const seqA = Array.from({ length: 10 }, () => nextRand(a));
    const seqB = Array.from({ length: 10 }, () => nextRand(b));

    expect(seqA).toEqual(seqB);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  test("clampToArena, distSq, normalize, circleOverlap work accurately", () => {
    const clamped = clampToArena(-50, 9999, 10);
    expect(clamped.x).toBe(ARENA_BOUNDS.minX + 10);
    expect(clamped.y).toBe(ARENA_BOUNDS.maxY - 10);

    expect(distSq(0, 0, 3, 4)).toBe(25);
    const n = normalize(3, 4);
    expect(n.x).toBeCloseTo(0.6, 5);
    expect(n.y).toBeCloseTo(0.8, 5);
    expect(normalize(0, 0)).toEqual({ x: 0, y: 0, mag: 0 });

    expect(circleOverlap(0, 0, 10, 15, 0, 10)).toBe(true);
    expect(circleOverlap(0, 0, 10, 25, 0, 10)).toBe(false);
  });

  test("updateSquashSpring smoothly restores squashX/squashY toward 1.0", () => {
    const entity = { squashX: 1.4, squashY: 0.65, squashVelX: 0, squashVelY: 0 };
    for (let i = 0; i < 90; i++) {
      updateSquashSpring(entity, 1 / 60);
    }
    expect(entity.squashX).toBeCloseTo(1, 2);
    expect(entity.squashY).toBeCloseTo(1, 2);
  });

  test("findSmartAimAngle prioritizes mouse aim, directional aim, then nearest enemy", () => {
    const state = createInitialState({ skipIntro: true });
    state.enemies = [];
    const p = state.players[0]!;
    p.x = 400;
    p.y = 300;
    p.facing = 1;

    const enemy = createEnemy(state, "sous_chef", 400, 180);
    state.enemies.push(enemy);

    // Mouse aim overrides enemy position
    const mouseAngle = findSmartAimAngle(p, state.enemies, 0, { aimX: 500, aimY: 300 });
    expect(mouseAngle).toBeCloseTo(0, 4);

    // Explicit aimDir overrides enemy position
    const dirAngle = findSmartAimAngle(p, state.enemies, 0, { aimDirX: 0, aimDirY: 1 });
    expect(dirAngle).toBeCloseTo(Math.PI / 2, 4);

    // Smart-aim locks onto nearby enemy when no explicit aim is given
    const smartAngle = findSmartAimAngle(p, state.enemies, 0);
    expect(smartAngle).toBeCloseTo(-Math.PI / 2, 4);

    // Falls back to fallbackAngle when no enemies exist
    expect(findSmartAimAngle(p, [], Math.PI)).toBeCloseTo(Math.PI, 4);
  });
});

describe("Wave Spawner, Power-Up Drops & Combo Scoring", () => {
  test("Act 1 waves spawn sous_chef, casserole_blob, gelatin_mold and frying_pan hazards", () => {
    const state = createInitialState({ startAct: 1, skipIntro: true, seed: 42 });
    expect(state.enemies.some((e) => e.kind === "sous_chef")).toBe(true);
    expect(state.enemies.some((e) => e.kind === "casserole_blob")).toBe(true);
    expect(state.hazards.length).toBe(0);

    state.wave = 2;
    state.enemies = [];
    state.hazards = [];
    spawnWave(state);
    expect(state.enemies.some((e) => e.kind === "gelatin_mold")).toBe(true);
    expect(state.hazards.some((h) => h.kind === "frying_pan")).toBe(true);
  });

  test("Act 2 waves introduce pilgrim_musketeer, gravy_boat, knife_ninja and parade_balloon hazards", () => {
    const state = createInitialState({ startAct: 2, skipIntro: true, seed: 77 });
    expect(state.enemies.some((e) => e.kind === "pilgrim_musketeer")).toBe(true);
    expect(state.enemies.some((e) => e.kind === "gravy_boat")).toBe(true);

    state.wave = 2;
    state.enemies = [];
    state.hazards = [];
    spawnWave(state);
    expect(state.enemies.some((e) => e.kind === "knife_ninja")).toBe(true);
    expect(state.hazards.some((h) => h.kind === "parade_balloon")).toBe(true);
  });

  test("Act 3 Wave 3 spawns Chef Gordon Carvsey scaled by player count with intro banter", () => {
    const solo = createInitialState({ startAct: 3, skipIntro: true, characters: ["cluck"] });
    solo.wave = 3;
    solo.enemies = [];
    spawnWave(solo);
    const soloBoss = solo.enemies.find((e) => e.kind === "boss_carvsey");
    expect(soloBoss).toBeDefined();
    expect(soloBoss!.maxHp).toBe(1200);
    expect(solo.banter?.text).toBe(BOSS_QUIPS.phase1);

    const coop = createInitialState({
      startAct: 3,
      skipIntro: true,
      mode: "online",
      characters: ["cluck", "tina", "baron"],
    });
    coop.wave = 3;
    coop.enemies = [];
    spawnWave(coop);
    const coopBoss = coop.enemies.find((e) => e.kind === "boss_carvsey");
    expect(coopBoss).toBeDefined();
    expect(coopBoss!.maxHp).toBeGreaterThan(1200);
  });

  test("all_gravy chaos modifier spawns extra gravy_puddle hazards and increases power-up drops", () => {
    const normal = createInitialState({ startAct: 1, skipIntro: true, seed: 99 });
    const gravy = createInitialState({
      startAct: 1,
      skipIntro: true,
      seed: 99,
      chaosModifiers: ["all_gravy"],
    });
    expect(gravy.hazards.filter((h) => h.kind === "gravy_puddle").length).toBeGreaterThan(0);

    let normalDrops = 0;
    let gravyDrops = 0;
    for (let i = 0; i < 200; i++) {
      if (maybeDropPowerUp(normal, STAGE_WIDTH / 2, 360)) normalDrops++;
      if (maybeDropPowerUp(gravy, STAGE_WIDTH / 2, 360)) gravyDrops++;
    }
    expect(gravyDrops).toBeGreaterThan(normalDrops);

    const forced = maybeDropPowerUp(normal, 500, 350, true);
    expect(forced).not.toBeNull();
  });

  test("addScore increments combo, updates maxCombo, emits combo_up and doubles with wishbone", () => {
    const state = createInitialState({ skipIntro: true });
    const p = state.players[0]!;
    state.events = [];

    for (let i = 0; i < 5; i++) {
      addScore(state, p, 100, p.x, p.y);
    }
    expect(state.combo).toBe(5);
    expect(state.maxCombo).toBe(5);
    expect(state.events.some((e) => e.type === "combo_up" && e.text === "PLUCKY")).toBe(true);

    const beforeWish = state.score;
    p.activePowerUp = "wishbone_boomerang";
    const pts = addScore(state, p, 100, p.x, p.y);
    expect(pts).toBe(250); // 100 * 1.25 (PLUCKY) * 2 (wishbone)
    expect(state.score - beforeWish).toBe(250);
    expect(state.combo).toBe(7); // +2 combo with wishbone
  });
});
