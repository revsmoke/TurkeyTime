import { afterEach, describe, expect, test } from "bun:test";
import type { GameEvent, GameEventType, TurkeyCharacterId } from "../../src/shared/types";
import { createAudioController } from "../../src/client/audio/audioEngine";
import { playFoleyEvent, playUiClickSfx } from "../../src/client/audio/foleySfx";
import { createMusicScheduler, type MusicMood } from "../../src/client/audio/musicLoop";

interface RampCall {
  kind: "set" | "exp" | "lin" | "cancel";
  value: number;
  time: number;
}

class MockParam {
  value = 0;
  calls: RampCall[] = [];
  setValueAtTime(v: number, t: number): this { this.value = v; this.calls.push({ kind: "set", value: v, time: t }); return this; }
  exponentialRampToValueAtTime(v: number, t: number): this { this.value = v; this.calls.push({ kind: "exp", value: v, time: t }); return this; }
  linearRampToValueAtTime(v: number, t: number): this { this.value = v; this.calls.push({ kind: "lin", value: v, time: t }); return this; }
  cancelScheduledValues(t: number): this { this.calls.push({ kind: "cancel", value: 0, time: t }); return this; }
}

class MockNode {
  connections: unknown[] = [];
  connect(target: unknown): unknown { this.connections.push(target); return target; }
  disconnect(): void { this.connections = []; }
}

class MockGainNode extends MockNode { gain = new MockParam(); }
class MockBiquadFilterNode extends MockNode { type: BiquadFilterType = "lowpass"; frequency = new MockParam(); Q = new MockParam(); }
class MockCompressorNode extends MockNode {
  threshold = new MockParam(); knee = new MockParam(); ratio = new MockParam();
  attack = new MockParam(); release = new MockParam();
}

class MockOscillatorNode extends MockNode {
  type: OscillatorType = "sine";
  frequency = new MockParam();
  detune = new MockParam();
  startedAt: number | null = null;
  stoppedAt: number | null = null;
  start(when = 0): void { this.startedAt = when; }
  stop(when = 0): void { this.stoppedAt = when; }
}

class MockBufferSourceNode extends MockNode {
  buffer: AudioBuffer | null = null;
  startedAt: number | null = null;
  stoppedAt: number | null = null;
  start(when = 0): void { this.startedAt = when; }
  stop(when = 0): void { this.stoppedAt = when; }
}

class MockAudioContext {
  currentTime = 1.0;
  sampleRate = 44100;
  state: AudioContextState = "suspended";
  destination = new MockNode();
  gains: MockGainNode[] = [];
  oscillators: MockOscillatorNode[] = [];
  filters: MockBiquadFilterNode[] = [];
  bufferSources: MockBufferSourceNode[] = [];
  compressors: MockCompressorNode[] = [];
  resumedCount = 0;

  createGain(): MockGainNode { const g = new MockGainNode(); g.gain.value = 1; this.gains.push(g); return g; }
  createOscillator(): MockOscillatorNode { const o = new MockOscillatorNode(); this.oscillators.push(o); return o; }
  createBiquadFilter(): MockBiquadFilterNode { const f = new MockBiquadFilterNode(); this.filters.push(f); return f; }
  createBufferSource(): MockBufferSourceNode { const s = new MockBufferSourceNode(); this.bufferSources.push(s); return s; }
  createDynamicsCompressor(): MockCompressorNode { const c = new MockCompressorNode(); this.compressors.push(c); return c; }
  createBuffer(_ch: number, length: number, sampleRate: number): AudioBuffer {
    const data = new Float32Array(length);
    return { length, sampleRate, numberOfChannels: 1, duration: length / sampleRate, getChannelData: () => data } as unknown as AudioBuffer;
  }
  async resume(): Promise<void> { this.resumedCount += 1; this.state = "running"; }
}

const originalAudioContext = (globalThis as { AudioContext?: unknown }).AudioContext;
let lastCreatedCtx: MockAudioContext | null = null;

function installMockAudioContext(): void {
  lastCreatedCtx = null;
  (globalThis as { AudioContext?: unknown }).AudioContext = class extends MockAudioContext {
    constructor() { super(); lastCreatedCtx = this; }
  };
}

function removeAudioContext(): void {
  delete (globalThis as { AudioContext?: unknown }).AudioContext;
}

afterEach(() => {
  if (originalAudioContext === undefined) removeAudioContext();
  else (globalThis as { AudioContext?: unknown }).AudioContext = originalAudioContext;
  lastCreatedCtx = null;
});

const evt = (type: GameEventType, extra: Partial<GameEvent> = {}): GameEvent => ({ type, x: 640, y: 360, ...extra });

describe("audioEngine (AudioController)", () => {
  test("gracefully no-ops in headless environments without AudioContext", () => {
    removeAudioContext();
    const audio = createAudioController();
    expect(audio.isMuted()).toBe(false);
    expect(() => audio.unlock()).not.toThrow();
    expect(() => audio.setMusicMood("action")).not.toThrow();
    expect(() => audio.playEvents([evt("shoot"), evt("turkey_time_start")])).not.toThrow();
    expect(() => audio.playUiClick()).not.toThrow();
    expect(audio.toggleMute()).toBe(true);
    expect(audio.isMuted()).toBe(true);
    audio.setMuted(false);
    expect(audio.isMuted()).toBe(false);
  });

  test("lazily creates AudioContext on unlock with master/compressor/music/sfx buses", () => {
    installMockAudioContext();
    const audio = createAudioController();
    expect(lastCreatedCtx).toBeNull();

    audio.setMusicMood("action");
    audio.unlock();

    expect(lastCreatedCtx).not.toBeNull();
    const ctx = lastCreatedCtx!;
    expect(ctx.resumedCount).toBe(1);
    expect(ctx.compressors.length).toBe(1);
    const comp = ctx.compressors[0]!;
    expect(comp.connections).toContain(ctx.destination);

    const masterGain = ctx.gains.find((g) => g.connections.includes(comp));
    expect(masterGain).toBeDefined();
    const musicGain = ctx.gains.find((g) => g.connections.includes(masterGain) && Math.abs(g.gain.value - 0.26) < 0.01);
    const sfxGain = ctx.gains.find((g) => g.connections.includes(masterGain) && Math.abs(g.gain.value - 0.55) < 0.01);
    expect(musicGain).toBeDefined();
    expect(sfxGain).toBeDefined();

    audio.setMusicMood("silent");
  });

  test("mute/unmute toggles master gain, suppresses SFX, and major stingers duck music", () => {
    installMockAudioContext();
    const audio = createAudioController();
    audio.unlock();
    const ctx = lastCreatedCtx!;
    const comp = ctx.compressors[0]!;
    const masterGain = ctx.gains.find((g) => g.connections.includes(comp))!;

    expect(audio.toggleMute()).toBe(true);
    expect(audio.isMuted()).toBe(true);
    expect(masterGain.gain.value).toBe(0);

    const oscBefore = ctx.oscillators.length;
    audio.playUiClick();
    audio.playEvents([evt("dash")]);
    expect(ctx.oscillators.length).toBe(oscBefore);

    audio.setMuted(false);
    expect(audio.isMuted()).toBe(false);
    expect(masterGain.gain.value).toBe(1);
    audio.playUiClick();
    expect(ctx.oscillators.length).toBeGreaterThan(oscBefore);

    audio.setMusicMood("action");
    const musicGain = ctx.gains.find((g) => Math.abs(g.gain.value - 0.26) < 0.01)!;
    const duckBus = ctx.gains.find((g) => g.connections.includes(musicGain))!;
    audio.playEvents([evt("boss_phase")]);
    expect(duckBus.gain.calls.some((c) => c.kind === "lin" && c.value < 0.5)).toBe(true);
    audio.setMusicMood("silent");
  });
});

describe("foleySfx", () => {
  test("synthesizes distinct shoot SFX per character and every required cartoon event", () => {
    const characters: TurkeyCharacterId[] = ["cluck", "tina", "baron", "dj"];
    const shootFreqs = characters.map((characterId) => {
      const ctx = new MockAudioContext();
      const dest = ctx.createGain();
      playFoleyEvent(ctx as unknown as AudioContext, dest as unknown as AudioNode, evt("shoot", { characterId }));
      expect(ctx.oscillators.length + ctx.bufferSources.length).toBeGreaterThan(0);
      return ctx.oscillators[0]?.frequency.calls[0]?.value ?? 0;
    });
    expect(new Set(shootFreqs).size).toBe(4);

    const allEvents: GameEventType[] = [
      "dash", "close_shave", "fury", "turkey_time_ready", "turkey_time_start", "tables_turned",
      "enemy_hit", "splat", "enemy_ko", "player_hit", "player_down", "player_revive",
      "pickup", "veto_reflect", "shing", "popcorn", "wave_clear", "boss_ko", "boss_phase",
      "act_start", "combo_up",
    ];
    for (const type of allEvents) {
      const ctx = new MockAudioContext();
      const dest = ctx.createGain();
      playFoleyEvent(ctx as unknown as AudioContext, dest as unknown as AudioNode, evt(type));
      expect(ctx.oscillators.length + ctx.bufferSources.length).toBeGreaterThan(0);
      for (const osc of ctx.oscillators) {
        expect(osc.startedAt).not.toBeNull();
        expect(osc.stoppedAt).not.toBeNull();
      }
    }
  });

  test("dash slide-whistle glides 340->980Hz, oven bell rings 1760/3520/5280Hz, gobble FM warbles 380Hz@24Hz", () => {
    const ctx = new MockAudioContext();
    const dest = ctx.createGain();
    playFoleyEvent(ctx as unknown as AudioContext, dest as unknown as AudioNode, evt("dash"));
    expect(ctx.oscillators[0]!.frequency.calls.find((c) => c.kind === "set")?.value).toBeCloseTo(340, 0);
    expect(ctx.oscillators[0]!.frequency.calls.find((c) => c.kind === "exp")?.value).toBeCloseTo(980, 0);

    const bellCtx = new MockAudioContext();
    const bellDest = bellCtx.createGain();
    playFoleyEvent(bellCtx as unknown as AudioContext, bellDest as unknown as AudioNode, evt("turkey_time_ready"));
    const bellFreqs = bellCtx.oscillators.map((o) => o.frequency.calls[0]?.value);
    expect(bellFreqs).toContain(1760);
    expect(bellFreqs).toContain(3520);
    expect(bellFreqs).toContain(5280);

    playUiClickSfx(bellCtx as unknown as AudioContext, bellDest as unknown as AudioNode);
    expect(bellCtx.oscillators.length).toBeGreaterThan(3);

    const gobbleCtx = new MockAudioContext();
    const gobbleDest = gobbleCtx.createGain();
    playFoleyEvent(gobbleCtx as unknown as AudioContext, gobbleDest as unknown as AudioNode, evt("turkey_time_start"));
    const gobbleFreqs = gobbleCtx.oscillators.map((o) => o.frequency.calls[0]?.value);
    expect(gobbleFreqs).toContain(380);
    expect(gobbleFreqs).toContain(24);
  });

  test("throttles rapid identical shoot events within 45ms and allows after gap", () => {
    const ctx = new MockAudioContext();
    const dest = ctx.createGain();
    playFoleyEvent(ctx as unknown as AudioContext, dest as unknown as AudioNode, evt("shoot", { characterId: "cluck" }));
    const afterFirst = ctx.oscillators.length;
    expect(afterFirst).toBeGreaterThan(0);

    ctx.currentTime += 0.01;
    playFoleyEvent(ctx as unknown as AudioContext, dest as unknown as AudioNode, evt("shoot", { characterId: "cluck" }));
    playFoleyEvent(ctx as unknown as AudioContext, dest as unknown as AudioNode, evt("shoot", { characterId: "cluck" }));
    expect(ctx.oscillators.length).toBe(afterFirst);

    ctx.currentTime += 0.05;
    playFoleyEvent(ctx as unknown as AudioContext, dest as unknown as AudioNode, evt("shoot", { characterId: "cluck" }));
    expect(ctx.oscillators.length).toBeGreaterThan(afterFirst);
  });
});

describe("musicLoop (createMusicScheduler)", () => {
  test("schedules lookahead cartoon swing notes across all moods, ducks, and stops cleanly", () => {
    const ctx = new MockAudioContext();
    const dest = ctx.createGain();
    const scheduler = createMusicScheduler(ctx as unknown as AudioContext, dest as unknown as AudioNode);

    const activeMoods: MusicMood[] = ["menu", "action", "boss", "turkey_time", "victory"];
    for (const mood of activeMoods) {
      const before = ctx.oscillators.length + ctx.bufferSources.length;
      scheduler.setMood(mood);
      expect(ctx.oscillators.length + ctx.bufferSources.length).toBeGreaterThan(before);
    }

    const duckBus = ctx.gains.find((g) => g.connections.includes(dest));
    expect(duckBus).toBeDefined();
    scheduler.duck(0.6);
    expect(duckBus!.gain.calls.some((c) => c.kind === "lin" && c.value < 0.6)).toBe(true);
    expect(duckBus!.gain.calls.some((c) => c.kind === "lin" && c.value >= 0.99)).toBe(true);

    scheduler.setMood("silent");
    scheduler.stop();
  });
});
