import { describe, expect, test } from "bun:test";
import { ARENA_BOUNDS, BOSS_QUIPS, FIXED_DT } from "../../src/shared/constants";
import { damageEnemy, ejectEnemyInPan, stepEnemies } from "../../src/shared/ai";
import { createInitialState } from "../../src/shared/engine";
import { createEnemy, spawnWave } from "../../src/shared/waves";

describe("Enemy Archetype AI & Status Effects", () => {
  test("casserole_blob splits into 2 mini_casserole enemies on KO", () => {
    const state = createInitialState({ skipIntro: true });
    state.enemies = [];
    const blob = createEnemy(state, "casserole_blob", 640, 360);
    state.enemies.push(blob);

    damageEnemy(state, blob, 100, state.players[0]);
    const minis = state.enemies.filter((e) => e.kind === "mini_casserole");
    expect(minis.length).toBe(2);
    expect(state.enemies.some((e) => e.id === blob.id)).toBe(false);
  });

  test("gelatin_mold ricochets off arena walls like a pinball", () => {
    const state = createInitialState({ skipIntro: true });
    state.enemies = [];
    const mold = createEnemy(state, "gelatin_mold", ARENA_BOUNDS.maxX - 32, 360);
    mold.vx = 240;
    mold.vy = 180;
    state.enemies.push(mold);

    for (let i = 0; i < 15; i++) {
      stepEnemies(state, FIXED_DT);
    }
    expect(mold.vx).toBeLessThan(0);
  });

  test("pilgrim_musketeer fires 3-way butter_pat spread", () => {
    const state = createInitialState({ skipIntro: true });
    state.enemies = [];
    state.projectiles = [];
    const pilgrim = createEnemy(state, "pilgrim_musketeer", 900, 360);
    pilgrim.attackCooldown = 0.01;
    state.enemies.push(pilgrim);

    for (let i = 0; i < 60; i++) {
      stepEnemies(state, FIXED_DT);
    }
    const pats = state.projectiles.filter((p) => p.kind === "butter_pat");
    expect(pats.length).toBeGreaterThanOrEqual(3);
  });

  test("gravy_boat charges in a straight line leaving gravy decals", () => {
    const state = createInitialState({ skipIntro: true });
    state.enemies = [];
    state.decals = [];
    const boat = createEnemy(state, "gravy_boat", 900, 360);
    boat.attackCooldown = 0.01;
    state.enemies.push(boat);

    for (let i = 0; i < 70; i++) {
      stepEnemies(state, FIXED_DT);
    }
    expect(state.decals.some((d) => d.kind === "gravy")).toBe(true);
  });

  test("knife_ninja emits shing glint during telegraph before fast dash-slash", () => {
    const state = createInitialState({ skipIntro: true });
    state.enemies = [];
    state.events = [];
    const ninja = createEnemy(state, "knife_ninja", 860, 360);
    ninja.attackCooldown = 0.01;
    state.enemies.push(ninja);

    let sawShing = false;
    let sawCharge = false;
    for (let i = 0; i < 60; i++) {
      stepEnemies(state, FIXED_DT);
      if (state.events.some((e) => e.type === "shing")) sawShing = true;
      if (ninja.state === "charge") sawCharge = true;
    }
    expect(sawShing).toBe(true);
    expect(sawCharge).toBe(true);
  });

  test("freezeTimer halts movement and slipTimer causes domino damage to nearby enemies", () => {
    const state = createInitialState({ skipIntro: true });
    state.enemies = [];
    const frozen = createEnemy(state, "sous_chef", 800, 360);
    frozen.freezeTimer = 2.0;
    state.enemies.push(frozen);

    stepEnemies(state, 0.25);
    expect(frozen.x).toBe(800);
    expect(frozen.y).toBe(360);
    expect(frozen.freezeTimer).toBeCloseTo(1.75, 2);

    const slider = createEnemy(state, "sous_chef", 500, 360);
    const victim = createEnemy(state, "sous_chef", 535, 360);
    slider.slipTimer = 1.0;
    slider.vx = 300;
    slider.vy = 0;
    state.enemies = [slider, victim];

    stepEnemies(state, 0.1);
    expect(victim.hp).toBeLessThan(victim.maxHp);
  });

  test("turkeyTimeTimer slows enemies to 50% speed and pan_ejected despawns after 0.8s", () => {
    const normalState = createInitialState({ skipIntro: true });
    normalState.enemies = [createEnemy(normalState, "gelatin_mold", 500, 360)];
    normalState.enemies[0]!.vx = 200;
    normalState.enemies[0]!.vy = 0;

    const slowState = createInitialState({ skipIntro: true });
    slowState.turkeyTimeTimer = 5.0;
    slowState.enemies = [createEnemy(slowState, "gelatin_mold", 500, 360)];
    slowState.enemies[0]!.vx = 200;
    slowState.enemies[0]!.vy = 0;

    stepEnemies(normalState, 0.2);
    stepEnemies(slowState, 0.2);
    const normalDist = normalState.enemies[0]!.x - 500;
    const slowDist = slowState.enemies[0]!.x - 500;
    expect(slowDist).toBeCloseTo(normalDist * 0.5, 1);

    const ejectTarget = normalState.enemies[0]!;
    ejectEnemyInPan(normalState, ejectTarget, normalState.players[0]);
    expect(ejectTarget.state).toBe("pan_ejected");
    for (let i = 0; i < 60; i++) {
      stepEnemies(normalState, FIXED_DT);
    }
    expect(normalState.enemies.length).toBe(0);
  });
});

describe("Boss AI — Chef Gordon Carvsey", () => {
  test("transitions through Phases 1 -> 2 -> 3 with helpers, weakPoint 2x crit, laser, salt shakers, and defeat", () => {
    const state = createInitialState({ startAct: 3, skipIntro: true, seed: 12 });
    state.wave = 3;
    state.enemies = [];
    state.hazards = [];
    state.projectiles = [];
    spawnWave(state);

    const boss = state.enemies.find((e) => e.kind === "boss_carvsey")!;
    expect(boss.bossPhase).toBe(1);

    // Phase 1 attacks
    boss.attackCooldown = 0.01;
    for (let i = 0; i < 40; i++) {
      stepEnemies(state, FIXED_DT);
    }
    expect(
      state.projectiles.some((p) => p.kind === "chef_flame" || p.kind === "homing_baster") ||
        state.hazards.some((h) => h.kind === "frying_pan"),
    ).toBe(true);

    // Drop HP below 66% -> Phase 2
    boss.hp = boss.maxHp * 0.6;
    state.events = [];
    stepEnemies(state, FIXED_DT);
    expect(boss.bossPhase).toBe(2);
    expect(state.banter?.text).toBe(BOSS_QUIPS.phase2);
    expect(state.enemies.length).toBeGreaterThanOrEqual(3); // boss + 2 helpers
    expect(state.hazards.some((h) => h.kind === "rotisserie_laser")).toBe(true);
    expect(boss.weakPointTimer).toBeGreaterThan(0);

    // Weak point deals 2x crit damage
    const hpBeforeCrit = boss.hp;
    damageEnemy(state, boss, 50, state.players[0]);
    expect(hpBeforeCrit - boss.hp).toBe(100);

    // Drop HP below 33% -> Phase 3
    boss.hp = boss.maxHp * 0.3;
    boss.attackCooldown = 0.01;
    stepEnemies(state, FIXED_DT);
    expect(boss.bossPhase).toBe(3);
    expect(state.banter?.text).toBe(BOSS_QUIPS.phase3);

    for (let i = 0; i < 90; i++) {
      stepEnemies(state, FIXED_DT);
    }
    expect(state.projectiles.some((p) => p.kind === "salt_shaker")).toBe(true);

    // Defeat boss
    state.events = [];
    damageEnemy(state, boss, 5000, state.players[0]);
    expect(state.events.some((e) => e.type === "boss_ko")).toBe(true);
    expect(state.banter?.text).toBe(BOSS_QUIPS.defeat);
  });
});
