import type { GameEvent, GameEventType, TurkeyCharacterId } from "../../shared/types";

const THROTTLE_SEC: Partial<Record<GameEventType, number>> = {
  shoot: 0.045,
  enemy_hit: 0.04,
  splat: 0.04,
  popcorn: 0.035,
  shing: 0.05,
  combo_up: 0.05,
  close_shave: 0.05,
  enemy_ko: 0.035,
  pickup: 0.035,
  turkey_time_ready: 0.08,
  turkey_time_start: 0.08,
  tables_turned: 0.08,
  fury: 0.08,
  wave_clear: 0.08,
  boss_ko: 0.08,
  boss_phase: 0.08,
};

const throttleStore = new WeakMap<AudioContext, Map<GameEventType, number>>();
const noiseBufferStore = new WeakMap<AudioContext, AudioBuffer>();

function shouldThrottle(ctx: AudioContext, type: GameEventType): boolean {
  const minGap = THROTTLE_SEC[type] ?? 0.025;
  let map = throttleStore.get(ctx);
  if (!map) {
    map = new Map<GameEventType, number>();
    throttleStore.set(ctx, map);
  }
  const now = ctx.currentTime;
  const prev = map.get(type);
  if (prev !== undefined && now >= prev && now - prev < minGap) {
    return true;
  }
  map.set(type, now);
  return false;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const cached = noiseBufferStore.get(ctx);
  if (cached) return cached;
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.9));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBufferStore.set(ctx, buffer);
  return buffer;
}

function tone(
  ctx: AudioContext,
  dest: AudioNode,
  opts: {
    type: OscillatorType;
    startHz: number;
    endHz?: number;
    startTime: number;
    dur: number;
    gain: number;
    attack?: number;
    exp?: boolean;
    filterHz?: number;
    filterType?: BiquadFilterType;
    q?: number;
  },
): void {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const t0 = opts.startTime;
  const t1 = t0 + opts.dur;
  const atk = opts.attack ?? 0.005;

  osc.type = opts.type;
  osc.frequency.setValueAtTime(Math.max(20, opts.startHz), t0);
  if (opts.endHz !== undefined) {
    if (opts.exp) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endHz), t1);
    } else {
      osc.frequency.linearRampToValueAtTime(Math.max(20, opts.endHz), t1);
    }
  }

  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.linearRampToValueAtTime(opts.gain, t0 + Math.min(atk, opts.dur * 0.4));
  amp.gain.exponentialRampToValueAtTime(0.0001, t1);

  if (opts.filterHz !== undefined) {
    const flt = ctx.createBiquadFilter();
    flt.type = opts.filterType ?? "lowpass";
    flt.frequency.setValueAtTime(opts.filterHz, t0);
    if (opts.q !== undefined) flt.Q.setValueAtTime(opts.q, t0);
    osc.connect(flt);
    flt.connect(amp);
  } else {
    osc.connect(amp);
  }

  amp.connect(dest);
  osc.start(t0);
  osc.stop(t1 + 0.01);
}

function fmWarble(
  ctx: AudioContext,
  dest: AudioNode,
  opts: {
    carrierType: OscillatorType;
    carrierHz: number;
    carrierEndHz?: number;
    modHz: number;
    modDepth: number;
    startTime: number;
    dur: number;
    gain: number;
  },
): void {
  const carrier = ctx.createOscillator();
  const mod = ctx.createOscillator();
  const modGain = ctx.createGain();
  const amp = ctx.createGain();
  const t0 = opts.startTime;
  const t1 = t0 + opts.dur;

  carrier.type = opts.carrierType;
  carrier.frequency.setValueAtTime(opts.carrierHz, t0);
  if (opts.carrierEndHz !== undefined) {
    carrier.frequency.exponentialRampToValueAtTime(Math.max(30, opts.carrierEndHz), t1);
  }

  mod.type = "sine";
  mod.frequency.setValueAtTime(opts.modHz, t0);
  modGain.gain.setValueAtTime(opts.modDepth, t0);

  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.linearRampToValueAtTime(opts.gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t1);

  mod.connect(modGain);
  modGain.connect(carrier.frequency);
  carrier.connect(amp);
  amp.connect(dest);

  mod.start(t0);
  carrier.start(t0);
  mod.stop(t1 + 0.01);
  carrier.stop(t1 + 0.01);
}

function noiseBurst(
  ctx: AudioContext,
  dest: AudioNode,
  opts: {
    startTime: number;
    dur: number;
    gain: number;
    filterType: BiquadFilterType;
    startHz: number;
    endHz?: number;
    q?: number;
    attack?: number;
  },
): void {
  const src = ctx.createBufferSource();
  const flt = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  const t0 = opts.startTime;
  const t1 = t0 + opts.dur;

  src.buffer = getNoiseBuffer(ctx);
  flt.type = opts.filterType;
  flt.frequency.setValueAtTime(Math.max(40, opts.startHz), t0);
  if (opts.endHz !== undefined) {
    flt.frequency.exponentialRampToValueAtTime(Math.max(40, opts.endHz), t1);
  }
  if (opts.q !== undefined) flt.Q.setValueAtTime(opts.q, t0);

  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.linearRampToValueAtTime(opts.gain, t0 + (opts.attack ?? 0.006));
  amp.gain.exponentialRampToValueAtTime(0.0001, t1);

  src.connect(flt);
  flt.connect(amp);
  amp.connect(dest);
  src.start(t0);
  src.stop(t1 + 0.01);
}

function playShoot(ctx: AudioContext, dest: AudioNode, t: number, charId?: TurkeyCharacterId): void {
  if (charId === "tina") {
    tone(ctx, dest, { type: "triangle", startHz: 320, endHz: 190, startTime: t, dur: 0.09, gain: 0.24, exp: true });
    noiseBurst(ctx, dest, { startTime: t, dur: 0.09, gain: 0.18, filterType: "bandpass", startHz: 1400, endHz: 460, q: 2.5 });
  } else if (charId === "baron") {
    tone(ctx, dest, { type: "sine", startHz: 165, endHz: 46, startTime: t, dur: 0.14, gain: 0.34, exp: true });
    noiseBurst(ctx, dest, { startTime: t, dur: 0.1, gain: 0.2, filterType: "lowpass", startHz: 620, endHz: 140 });
  } else if (charId === "dj") {
    tone(ctx, dest, { type: "sawtooth", startHz: 540, endHz: 135, startTime: t, dur: 0.11, gain: 0.2, exp: true, filterHz: 1500, q: 5 });
  } else {
    tone(ctx, dest, { type: "triangle", startHz: 780, endHz: 250, startTime: t, dur: 0.065, gain: 0.24, exp: true });
    noiseBurst(ctx, dest, { startTime: t, dur: 0.035, gain: 0.13, filterType: "bandpass", startHz: 2200, q: 3 });
  }
}

function playBrassChord(ctx: AudioContext, dest: AudioNode, notes: number[], t: number, dur: number, gain: number): void {
  for (const hz of notes) {
    tone(ctx, dest, { type: "sawtooth", startHz: hz, startTime: t, dur, gain, attack: 0.012, filterHz: 1900, q: 1.2 });
  }
}

export function playUiClickSfx(ctx: AudioContext, dest: AudioNode): void {
  const t = ctx.currentTime;
  tone(ctx, dest, { type: "triangle", startHz: 680, endHz: 1060, startTime: t, dur: 0.055, gain: 0.22, exp: true });
  tone(ctx, dest, { type: "sine", startHz: 1320, startTime: t + 0.015, dur: 0.035, gain: 0.1 });
}

export function playFoleyEvent(ctx: AudioContext, dest: AudioNode, event: GameEvent): void {
  if (shouldThrottle(ctx, event.type)) return;
  const t = ctx.currentTime;

  switch (event.type) {
    case "shoot":
      playShoot(ctx, dest, t, event.characterId);
      break;
    case "dash":
      tone(ctx, dest, { type: "sine", startHz: 340, endHz: 980, startTime: t, dur: 0.16, gain: 0.28, exp: true });
      break;
    case "close_shave":
      [1318, 1760, 2637].forEach((hz, i) =>
        tone(ctx, dest, { type: "sine", startHz: hz, startTime: t + i * 0.032, dur: 0.09, gain: 0.16 }),
      );
      break;
    case "fury":
      playBrassChord(ctx, dest, [261.6, 329.6, 392, 523.3], t, 0.26, 0.14);
      noiseBurst(ctx, dest, { startTime: t, dur: 0.22, gain: 0.22, filterType: "bandpass", startHz: 420, endHz: 2400, q: 1.8 });
      break;
    case "turkey_time_ready":
      [1760, 3520, 5280].forEach((hz, i) =>
        tone(ctx, dest, { type: "sine", startHz: hz, startTime: t, dur: 0.55 - i * 0.08, gain: 0.24 / (i + 1) }),
      );
      break;
    case "turkey_time_start":
      playBrassChord(ctx, dest, [261.6, 329.6, 392, 523.3], t, 0.45, 0.14);
      fmWarble(ctx, dest, { carrierType: "triangle", carrierHz: 380, carrierEndHz: 440, modHz: 24, modDepth: 115, startTime: t + 0.05, dur: 0.34, gain: 0.3 });
      break;
    case "tables_turned":
      fmWarble(ctx, dest, { carrierType: "sine", carrierHz: 170, carrierEndHz: 380, modHz: 18, modDepth: 75, startTime: t, dur: 0.3, gain: 0.26 });
      [410, 645, 980].forEach((hz, i) =>
        tone(ctx, dest, { type: "square", startHz: hz, startTime: t + 0.04, dur: 0.24, gain: 0.13 / (i + 1), filterType: "highpass", filterHz: 360 }),
      );
      tone(ctx, dest, { type: "sine", startHz: 520, endHz: 1480, startTime: t + 0.08, dur: 0.22, gain: 0.18, exp: true });
      break;
    case "enemy_hit":
    case "splat":
      noiseBurst(ctx, dest, { startTime: t, dur: 0.11, gain: 0.22, filterType: "bandpass", startHz: 920, endHz: 260, q: 2.2 });
      tone(ctx, dest, { type: "sine", startHz: 290, endHz: 92, startTime: t, dur: 0.09, gain: 0.2, exp: true });
      break;
    case "enemy_ko":
      tone(ctx, dest, { type: "sine", startHz: 240, endHz: 580, startTime: t, dur: 0.075, gain: 0.24, exp: true });
      tone(ctx, dest, { type: "sine", startHz: 760, endHz: 220, startTime: t + 0.06, dur: 0.14, gain: 0.22, exp: true });
      break;
    case "player_hit":
      fmWarble(ctx, dest, { carrierType: "sawtooth", carrierHz: 430, carrierEndHz: 210, modHz: 28, modDepth: 95, startTime: t, dur: 0.22, gain: 0.24 });
      tone(ctx, dest, { type: "sine", startHz: 150, endHz: 62, startTime: t, dur: 0.15, gain: 0.3, exp: true });
      break;
    case "player_down":
      tone(ctx, dest, { type: "sine", startHz: 620, endHz: 145, startTime: t, dur: 0.34, gain: 0.26, exp: true });
      tone(ctx, dest, { type: "triangle", startHz: 130, endHz: 52, startTime: t + 0.2, dur: 0.18, gain: 0.28, exp: true });
      break;
    case "player_revive":
      [523.3, 659.3, 784, 1046.5].forEach((hz, i) =>
        tone(ctx, dest, { type: "triangle", startHz: hz, startTime: t + i * 0.055, dur: 0.16, gain: 0.2 }),
      );
      break;
    case "pickup":
      [1046.5, 1318.5, 1568].forEach((hz, i) =>
        tone(ctx, dest, { type: "triangle", startHz: hz, startTime: t + i * 0.05, dur: 0.12, gain: 0.22 }),
      );
      break;
    case "veto_reflect":
      [340, 560, 890].forEach((hz) =>
        tone(ctx, dest, { type: "square", startHz: hz, startTime: t, dur: 0.14, gain: 0.1, filterType: "highpass", filterHz: 320 }),
      );
      tone(ctx, dest, { type: "sine", startHz: 420, endHz: 1520, startTime: t + 0.03, dur: 0.16, gain: 0.22, exp: true });
      break;
    case "shing":
      noiseBurst(ctx, dest, { startTime: t, dur: 0.13, gain: 0.2, filterType: "highpass", startHz: 1900, endHz: 6200, q: 3 });
      tone(ctx, dest, { type: "sine", startHz: 2800, endHz: 3700, startTime: t, dur: 0.11, gain: 0.11, exp: true });
      break;
    case "popcorn":
      noiseBurst(ctx, dest, { startTime: t, dur: 0.04, gain: 0.2, filterType: "bandpass", startHz: 2400, endHz: 900, q: 4 });
      tone(ctx, dest, { type: "triangle", startHz: 640, endHz: 220, startTime: t, dur: 0.045, gain: 0.18, exp: true });
      break;
    case "wave_clear":
    case "boss_ko":
      [523.3, 659.3, 784, 1046.5].forEach((hz, i) =>
        tone(ctx, dest, { type: "sawtooth", startHz: hz, startTime: t + i * 0.085, dur: i === 3 ? 0.36 : 0.12, gain: 0.16, filterHz: 2200 }),
      );
      noiseBurst(ctx, dest, { startTime: t + 0.08, dur: 0.55, gain: 0.18, filterType: "bandpass", startHz: 1100, endHz: 1700, q: 1.1, attack: 0.12 });
      break;
    case "boss_phase":
      [0, 0.16, 0.32].forEach((off, i) => {
        const hz = i === 2 ? 77.8 : 98;
        const dur = i === 2 ? 0.42 : 0.14;
        tone(ctx, dest, { type: "sine", startHz: hz * 1.4, endHz: hz * 0.85, startTime: t + off, dur, gain: 0.32, exp: true });
        tone(ctx, dest, { type: "sawtooth", startHz: hz, startTime: t + off, dur, gain: 0.18, filterHz: 520 });
      });
      break;
    case "act_start":
      [392, 493.9, 587.3].forEach((hz, i) =>
        tone(ctx, dest, { type: "sawtooth", startHz: hz, startTime: t + i * 0.075, dur: 0.15, gain: 0.15, filterHz: 2000 }),
      );
      break;
    case "combo_up": {
      const bonus = Math.min(12, event.value ?? 1) * 45;
      tone(ctx, dest, { type: "triangle", startHz: 660 + bonus, endHz: 990 + bonus, startTime: t, dur: 0.08, gain: 0.18, exp: true });
      break;
    }
  }
}
