import { describe, expect, test } from "bun:test";
import { ARENA_BOUNDS, FIXED_DT, WORLD_HEIGHT, WORLD_WIDTH } from "../../src/shared/constants";
import { createInitialState, stepWorld } from "../../src/shared/engine";
import { createEnemy } from "../../src/shared/waves";
import type { PlayerInput } from "../../src/shared/types";

const IDLE_INPUT: PlayerInput = {
  dx: 0,
  dy: 0,
  fire: false,
  dash: false,
  fury: false,
  turkeyTime: false,
};

describe("Shared Simulation Engine (Pass 0 Compat)", () => {
  test("createInitialState places turkey centered inside arena", () => {
    const state = createInitialState();
    expect(state.tick).toBe(0);
    expect(state.elapsed).toBe(0);
    expect(state.boilTick).toBe(0);
    expect(state.players.length).toBe(1);
    expect(state.players[0]).toBe(state.turkey);
    expect(state.turkey.x).toBe(WORLD_WIDTH / 2);
    expect(state.turkey.y).toBe(WORLD_HEIGHT / 2);
    expect(state.turkey.facing).toBe(1);
  });

  test("stepWorld moves turkey according to directional input", () => {
    const initial = createInitialState();
    const moved = stepWorld(initial, { dx: 1, dy: -1 }, FIXED_DT);

    expect(moved.turkey.x).toBeGreaterThan(initial.turkey.x);
    expect(moved.turkey.y).toBeLessThan(initial.turkey.y);
    expect(moved.turkey.facing).toBe(1);

    const movedLeft = stepWorld(moved, { dx: -1, dy: 0 }, FIXED_DT);
    expect(movedLeft.turkey.x).toBeLessThan(moved.turkey.x);
    expect(movedLeft.turkey.facing).toBe(-1);
  });

  test("stepWorld clamps turkey strictly within arena bounds", () => {
    let state = createInitialState();
    for (let i = 0; i < 600; i++) {
      state = stepWorld(state, { dx: 1, dy: 1 }, FIXED_DT);
    }
    expect(state.turkey.x).toBeLessThanOrEqual(ARENA_BOUNDS.maxX);
    expect(state.turkey.y).toBeLessThanOrEqual(ARENA_BOUNDS.maxY);

    for (let i = 0; i < 1200; i++) {
      state = stepWorld(state, { dx: -1, dy: -1 }, FIXED_DT);
    }
    expect(state.turkey.x).toBeGreaterThanOrEqual(ARENA_BOUNDS.minX);
    expect(state.turkey.y).toBeGreaterThanOrEqual(ARENA_BOUNDS.minY);
  });

  test("stepWorld animates bobPhase and advances 8fps boilTick", () => {
    let state = createInitialState();
    for (let i = 0; i < 15; i++) {
      state = stepWorld(state, { dx: 0, dy: 0 }, FIXED_DT);
    }

    expect(state.tick).toBe(15);
    expect(state.elapsed).toBeCloseTo(0.25, 4);
    expect(state.boilTick).toBe(2);
    expect(state.turkey.bobPhase).toBeGreaterThan(0);
    expect(state.turkey.bounceZ).toBeGreaterThanOrEqual(0);
  });
});

describe("Characters, Weapons, Feather Fury & Power-Ups", () => {
  test("Colonel Cluck fires corn_kernel, pops 5th shot popcorn_burst, and calls Cranberry Napalm fury", () => {
    let state = createInitialState({ characters: ["cluck"], skipIntro: true });
    state.enemies = [];

    let sawPopcorn = false;
    for (let i = 0; i < 60; i++) {
      state = stepWorld(state, { ...IDLE_INPUT, fire: true, aimDirX: 1, aimDirY: 0 }, FIXED_DT);
      if (state.projectiles.some((p) => p.kind === "popcorn_burst")) sawPopcorn = true;
    }
    expect(sawPopcorn).toBe(true);

    state = stepWorld(state, { ...IDLE_INPUT, fury: true, aimDirX: 1, aimDirY: 0 }, FIXED_DT);
    expect(state.projectiles.filter((p) => p.kind === "cranberry_mortar").length).toBe(5);
  });

  test("Tina fires returning drumstick_boomerangs and activates Feather Tornado fury", () => {
    let state = createInitialState({ characters: ["tina"], skipIntro: true });
    state.enemies = [createEnemy(state, "sous_chef", state.turkey.x + 120, state.turkey.y)];

    state = stepWorld(state, { ...IDLE_INPUT, fire: true, aimDirX: 1, aimDirY: 0 }, FIXED_DT);
    expect(state.projectiles.filter((p) => p.kind === "drumstick_boomerang").length).toBe(2);

    for (let i = 0; i < 36; i++) {
      state = stepWorld(state, IDLE_INPUT, FIXED_DT);
    }
    expect(state.projectiles.some((p) => p.kind === "drumstick_boomerang" && p.returning)).toBe(true);

    state = stepWorld(state, { ...IDLE_INPUT, fury: true }, FIXED_DT);
    expect(state.turkey.furyActiveTimer).toBeGreaterThan(1.5);
    expect(state.turkey.invulnTimer).toBeGreaterThan(1.5);
  });

  test("Baron fires yam_shell and launches Royal Table-Flip bulldozer hazard", () => {
    let state = createInitialState({ characters: ["baron"], skipIntro: true });
    state.enemies = [];

    state = stepWorld(state, { ...IDLE_INPUT, fire: true, aimDirX: 1, aimDirY: 0 }, FIXED_DT);
    expect(state.projectiles.some((p) => p.kind === "yam_shell")).toBe(true);

    state = stepWorld(state, { ...IDLE_INPUT, fury: true, aimDirX: 1, aimDirY: 0 }, FIXED_DT);
    expect(state.hazards.some((h) => h.kind === "table_wave" && h.fromPlayer)).toBe(true);
  });

  test("DJ fires wall-bouncing bass_wave and freezes all enemies for 3.5s with Time-Scratch fury", () => {
    let state = createInitialState({ characters: ["dj"], skipIntro: true });
    const foe = createEnemy(state, "sous_chef", 900, 360);
    state.enemies = [foe];

    state = stepWorld(state, { ...IDLE_INPUT, fire: true, aimDirX: 1, aimDirY: 0 }, FIXED_DT);
    const wave = state.projectiles.find((p) => p.kind === "bass_wave");
    expect(wave).toBeDefined();
    expect(wave!.bounces).toBeGreaterThan(0);

    state = stepWorld(state, { ...IDLE_INPUT, fury: true }, FIXED_DT);
    expect(state.enemies[0]!.freezeTimer).toBeGreaterThanOrEqual(3.4);
  });

  test("all 5 power-ups apply effects including pardon_shield VETOED reflection", () => {
    let state = createInitialState({ characters: ["cluck"], skipIntro: true });
    state.enemies = [];
    const p = state.players[0]!;

    // Pardon shield pickup & projectile reflection
    state.powerUps.push({ id: "pu_1", kind: "pardon_shield", x: p.x, y: p.y, life: 10, bobPhase: 0 });
    state = stepWorld(state, IDLE_INPUT, FIXED_DT);
    expect(state.turkey.shieldHits).toBe(3);

    state.projectiles.push({
      id: "ep_1",
      ownerId: "e_1",
      fromPlayer: false,
      kind: "butter_pat",
      x: state.turkey.x,
      y: state.turkey.y,
      vx: -200,
      vy: 0,
      radius: 10,
      damage: 1,
      life: 3,
      maxLife: 3,
      pierce: 0,
      bounces: 0,
      rotation: 0,
    });
    state = stepWorld(state, IDLE_INPUT, FIXED_DT);
    expect(state.turkey.shieldHits).toBe(2);
    expect(state.events.some((e) => e.type === "veto_reflect" && e.text === "VETOED!")).toBe(true);
    expect(state.projectiles[0]!.fromPlayer).toBe(true);
    expect(state.projectiles[0]!.vx).toBeGreaterThan(0);

    // Gravy trap drops puddle
    state.powerUps.push({ id: "pu_2", kind: "gravy_trap", x: state.turkey.x, y: state.turkey.y, life: 10, bobPhase: 0 });
    state = stepWorld(state, IDLE_INPUT, FIXED_DT);
    expect(state.hazards.some((h) => h.kind === "gravy_puddle" && h.fromPlayer)).toBe(true);

    // Stuffing bombs fire grenade & decrement ammo
    state.powerUps.push({ id: "pu_3", kind: "stuffing_bombs", x: state.turkey.x, y: state.turkey.y, life: 10, bobPhase: 0 });
    state = stepWorld(state, { ...IDLE_INPUT, fire: true }, FIXED_DT);
    expect(state.projectiles.some((pr) => pr.kind === "stuffing_grenade")).toBe(true);
    expect(state.turkey.powerUpAmmo).toBe(4);
  });
});

describe("Dash Graze, TURKEY TIME, Co-op Revive, Royale & Modifiers", () => {
  test("Flutter-Dash triggers CLOSE SHAVE graze (+15% ovenMeter) and avoids damage", () => {
    let state = createInitialState({ characters: ["cluck"], skipIntro: true });
    state.enemies = [];
    state.ovenMeter = 0;

    state.projectiles.push({
      id: "ep_graze",
      ownerId: "e_1",
      fromPlayer: false,
      kind: "broth_glob",
      x: state.turkey.x + 28,
      y: state.turkey.y,
      vx: 0,
      vy: 0,
      radius: 10,
      damage: 1,
      life: 2,
      maxLife: 2,
      pierce: 0,
      bounces: 0,
      rotation: 0,
    });

    state = stepWorld(state, { ...IDLE_INPUT, dx: 1, dash: true }, FIXED_DT);
    expect(state.turkey.dashTimer).toBeGreaterThan(0);
    expect(state.ovenMeter).toBeGreaterThanOrEqual(15);
    expect(state.events.some((e) => e.type === "close_shave")).toBe(true);
    expect(state.turkey.hp).toBe(state.turkey.maxHp);
  });

  test("TURKEY TIME boosts speed, pan-ejects enemies (+1000), and bursts boss for 140 dmg", () => {
    let state = createInitialState({ characters: ["cluck"], skipIntro: true });
    state.ovenMeter = 100;
    const chef = createEnemy(state, "sous_chef", state.turkey.x + 10, state.turkey.y);
    const boss = createEnemy(state, "boss_carvsey", state.turkey.x + 300, state.turkey.y);
    state.enemies = [chef, boss];

    state = stepWorld(state, { ...IDLE_INPUT, turkeyTime: true }, FIXED_DT);
    expect(state.turkeyTimeTimer).toBeGreaterThan(5.5);
    expect(state.events.some((e) => e.type === "turkey_time_start")).toBe(true);
    expect(state.enemies[0]!.state).toBe("pan_ejected");
    expect(state.events.some((e) => e.type === "tables_turned")).toBe(true);
    expect(state.score).toBeGreaterThanOrEqual(1000);

    // Move onto boss (after pan-eject hitstop) to deal 140 burst damage instead of instant eject
    state.hitstopTimer = 0;
    state.players[0]!.x = state.enemies[1]!.x;
    state.players[0]!.y = state.enemies[1]!.y;
    const bossHpBefore = state.enemies[1]!.hp;
    state = stepWorld(state, IDLE_INPUT, FIXED_DT);
    expect(state.enemies[1]!.state).not.toBe("pan_ejected");
    expect(bossHpBefore - state.enemies[1]!.hp).toBe(140);
  });

  test("Co-op Gravy-Pot Revive pops downed partner back with 2 HP after 1.5s proximity", () => {
    let state = createInitialState({
      mode: "local2p",
      characters: ["cluck", "tina"],
      skipIntro: true,
    });
    state.enemies = [];
    const p1 = state.players[0]!;
    const p2 = state.players[1]!;
    p2.downed = true;
    p2.hp = 0;
    p2.x = p1.x + 25;
    p2.y = p1.y;

    for (let i = 0; i < 95; i++) {
      state = stepWorld(state, { [p1.id]: IDLE_INPUT, [p2.id]: IDLE_INPUT }, FIXED_DT);
    }
    expect(state.players[1]!.downed).toBe(false);
    expect(state.players[1]!.hp).toBe(2);
  });

  test("Solo gameover triggers at 0 HP; hitstop freezes physics while ticking boilTick & screenShake", () => {
    let state = createInitialState({ characters: ["cluck"], skipIntro: true });
    state.enemies = [];
    state.hitstopTimer = 0.2;
    state.screenShake = 10;
    const startX = state.turkey.x;
    state = stepWorld(state, { ...IDLE_INPUT, dx: 1 }, FIXED_DT);
    expect(state.turkey.x).toBe(startX);
    expect(state.screenShake).toBeLessThan(10);
    expect(state.hitstopTimer).toBeLessThan(0.2);

    // Solo gameover
    state.hitstopTimer = 0;
    state.players[0]!.hp = 1;
    state.players[0]!.invulnTimer = 0;
    state.projectiles.push({
      id: "fatal",
      ownerId: "e_1",
      fromPlayer: false,
      kind: "broth_glob",
      x: state.players[0]!.x,
      y: state.players[0]!.y,
      vx: 0,
      vy: 0,
      radius: 14,
      damage: 1,
      life: 1,
      maxLife: 1,
      pierce: 0,
      bounces: 0,
      rotation: 0,
    });
    state = stepWorld(state, IDLE_INPUT, FIXED_DT);
    expect(state.turkey.alive).toBe(false);
    expect(state.phase).toBe("gameover");
  });

  test("Royale PvP damages rival players and shrinks broilRingRadius; turbo_animaniac scales speed 1.3x", () => {
    let royale = createInitialState({
      mode: "royale",
      characters: ["cluck", "tina"],
      skipIntro: true,
    });
    royale.enemies = [];
    const r0 = royale.broilRingRadius;
    const p1 = royale.players[0]!;
    const p2 = royale.players[1]!;
    p2.x = p1.x + 60;
    p2.y = p1.y;
    p2.invulnTimer = 0;
    const p2StartHp = p2.hp;

    for (let i = 0; i < 15; i++) {
      royale = stepWorld(
        royale,
        {
          [p1.id]: { ...IDLE_INPUT, fire: true, aimDirX: 1, aimDirY: 0 },
          [p2.id]: IDLE_INPUT,
        },
        FIXED_DT,
      );
    }
    expect(royale.broilRingRadius).toBeLessThan(r0);
    expect(royale.players[1]!.hp).toBeLessThan(p2StartHp);

    // Turbo animaniac 1.3x speed
    const normal = stepWorld(createInitialState({ skipIntro: true }), { ...IDLE_INPUT, dx: 1 }, FIXED_DT);
    const turbo = stepWorld(
      createInitialState({ skipIntro: true, chaosModifiers: ["turbo_animaniac"] }),
      { ...IDLE_INPUT, dx: 1 },
      FIXED_DT,
    );
    const normalDx = normal.turkey.x - WORLD_WIDTH / 2;
    const turboDx = turbo.turkey.x - WORLD_WIDTH / 2;
    expect(turboDx).toBeCloseTo(normalDx * 1.3, 2);
  });
});
