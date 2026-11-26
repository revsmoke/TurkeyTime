export type MusicMood = "menu" | "action" | "boss" | "turkey_time" | "victory" | "silent";

export interface MusicScheduler {
  setMood: (mood: MusicMood) => void;
  stop: () => void;
  duck: (durationSec: number) => void;
  getMood: () => MusicMood;
}

interface MoodPattern {
  bpm: number;
  swing: number; // fraction of beat for odd 8th-notes (0.5 = straight, 0.62 = bouncy swing)
  bass: (number | null)[];
  banjo: (number | null)[];
  brass: (number[] | null)[];
  snare: number[]; // 0 = off, 1 = soft brush, 2 = accent
}

// 16 eighth-note steps (2 bars of 4/4) per mood
const PATTERNS: Record<Exclude<MusicMood, "silent">, MoodPattern> = {
  menu: {
    bpm: 118,
    swing: 0.58,
    bass: [48, null, 55, null, 52, null, 55, null, 53, null, 57, null, 55, null, 50, null],
    banjo: [null, 64, null, 67, null, 64, null, 72, null, 65, null, 69, null, 67, 71, null],
    brass: [null, null, null, null, [64, 67], null, null, null, null, null, null, null, [62, 67], null, null, null],
    snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0],
  },
  action: {
    bpm: 136,
    swing: 0.62,
    bass: [41, null, 45, null, 48, null, 50, 49, 46, null, 50, null, 48, null, 45, 43],
    banjo: [null, 65, null, 69, null, 65, null, 72, null, 70, null, 65, null, 69, null, 72],
    brass: [[65, 69, 72], null, null, [67, 70], null, null, [69, 72], null, [70, 74], null, null, [69, 72], null, [67, 70], [65, 69], null],
    snare: [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 2],
  },
  boss: {
    bpm: 148,
    swing: 0.54,
    bass: [38, 38, 41, null, 44, null, 45, 44, 38, 38, 41, null, 46, 45, 44, 41],
    banjo: [null, 62, null, 65, null, 68, null, 69, null, 62, null, 65, null, 70, null, 68],
    brass: [[50, 57, 62], null, [53, 60], null, [56, 62], null, [57, 64], null, [50, 57, 62], null, [53, 60], [56, 62], [58, 65], null, [57, 64], null],
    snare: [1, 0, 2, 1, 1, 0, 2, 1, 1, 0, 2, 1, 2, 1, 2, 2],
  },
  turkey_time: {
    bpm: 160,
    swing: 0.6,
    bass: [43, null, 47, null, 50, null, 52, 54, 55, null, 52, null, 50, null, 47, 45],
    banjo: [null, 67, 71, 74, null, 67, 71, 74, null, 72, 76, 79, null, 71, 74, 79],
    brass: [[67, 71, 74], null, [71, 74, 79], null, [74, 79], [72, 76], [71, 74], null, [72, 76, 79], null, [74, 78, 81], null, [79, 83], null, [74, 79], [79, 83]],
    snare: [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 2, 1, 2, 2],
  },
  victory: {
    bpm: 128,
    swing: 0.58,
    bass: [48, null, 52, null, 55, null, 52, null, 53, null, 57, null, 55, null, 60, null],
    banjo: [null, 64, null, 67, null, 72, null, 67, null, 69, null, 72, null, 71, null, 76],
    brass: [[60, 64, 67], null, null, [64, 67, 72], null, null, [67, 72, 76], null, [65, 69, 72], null, [67, 71, 74], null, [72, 76, 79], null, null, null],
    snare: [0, 0, 2, 1, 0, 0, 2, 1, 0, 1, 2, 0, 1, 1, 2, 0],
  },
};

const LOOKAHEAD_SEC = 0.12;
const POLL_MS = 30;

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.2));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    ch[i] = Math.random() * 2 - 1;
  }
  return buf;
}

function playTuba(ctx: AudioContext, dest: AudioNode, hz: number, time: number, dur: number, heavy: boolean): void {
  const osc = ctx.createOscillator();
  const sub = ctx.createOscillator();
  const flt = ctx.createBiquadFilter();
  const amp = ctx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(hz, time);
  sub.type = "sine";
  sub.frequency.setValueAtTime(hz * 0.5, time);

  flt.type = "lowpass";
  flt.frequency.setValueAtTime(heavy ? 360 : 480, time);

  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(heavy ? 0.34 : 0.28, time + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  osc.connect(flt);
  sub.connect(flt);
  flt.connect(amp);
  amp.connect(dest);

  osc.start(time);
  sub.start(time);
  osc.stop(time + dur + 0.01);
  sub.stop(time + dur + 0.01);
}

function playBanjo(ctx: AudioContext, dest: AudioNode, hz: number, time: number): void {
  const osc = ctx.createOscillator();
  const flt = ctx.createBiquadFilter();
  const amp = ctx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(hz, time);

  flt.type = "bandpass";
  flt.frequency.setValueAtTime(Math.min(2800, hz * 3), time);
  flt.Q.setValueAtTime(1.6, time);

  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(0.16, time + 0.004);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);

  osc.connect(flt);
  flt.connect(amp);
  amp.connect(dest);
  osc.start(time);
  osc.stop(time + 0.12);
}

function playBrassHit(ctx: AudioContext, dest: AudioNode, midis: number[], time: number, dur: number): void {
  const flt = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  flt.type = "lowpass";
  flt.frequency.setValueAtTime(2200, time);
  flt.frequency.exponentialRampToValueAtTime(780, time + dur);

  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(0.11, time + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  flt.connect(amp);
  amp.connect(dest);

  for (const m of midis) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(midiToHz(m), time);
    osc.connect(flt);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }
}

function playBrushSnare(ctx: AudioContext, dest: AudioNode, noise: AudioBuffer, time: number, accent: boolean): void {
  const src = ctx.createBufferSource();
  const flt = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  const dur = accent ? 0.095 : 0.045;

  src.buffer = noise;
  flt.type = "highpass";
  flt.frequency.setValueAtTime(accent ? 1800 : 3600, time);

  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.linearRampToValueAtTime(accent ? 0.16 : 0.07, time + 0.004);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  src.connect(flt);
  flt.connect(amp);
  amp.connect(dest);
  src.start(time);
  src.stop(time + dur + 0.01);
}

export function createMusicScheduler(ctx: AudioContext, dest: AudioNode): MusicScheduler {
  const musicBus = ctx.createGain();
  musicBus.gain.setValueAtTime(1, ctx.currentTime);
  musicBus.connect(dest);

  const noiseBuf = createNoiseBuffer(ctx);
  let mood: MusicMood = "silent";
  let stepIndex = 0;
  let nextStepTime = 0;
  let timerId: ReturnType<typeof setInterval> | null = null;

  function stepDuration(pattern: MoodPattern, step: number): number {
    const beatSec = 60 / pattern.bpm;
    return step % 2 === 0 ? beatSec * pattern.swing : beatSec * (1 - pattern.swing);
  }

  function scheduleStep(pattern: MoodPattern, step: number, time: number): void {
    const idx = step % 16;
    const bassNote = pattern.bass[idx];
    const banjoNote = pattern.banjo[idx];
    const brassChord = pattern.brass[idx];
    const snareLevel = pattern.snare[idx] ?? 0;

    if (bassNote !== null && bassNote !== undefined) {
      playTuba(ctx, musicBus, midiToHz(bassNote), time, (60 / pattern.bpm) * 0.72, mood === "boss");
    }
    if (banjoNote !== null && banjoNote !== undefined) {
      playBanjo(ctx, musicBus, midiToHz(banjoNote), time);
    }
    if (brassChord && brassChord.length > 0) {
      playBrassHit(ctx, musicBus, brassChord, time, (60 / pattern.bpm) * 0.42);
    }
    if (snareLevel > 0) {
      playBrushSnare(ctx, musicBus, noiseBuf, time, snareLevel >= 2);
    }
  }

  function tick(): void {
    if (mood === "silent") return;
    const pattern = PATTERNS[mood];
    if (nextStepTime < ctx.currentTime - 0.25) {
      nextStepTime = ctx.currentTime + 0.02;
    }
    while (nextStepTime < ctx.currentTime + LOOKAHEAD_SEC) {
      scheduleStep(pattern, stepIndex, nextStepTime);
      nextStepTime += stepDuration(pattern, stepIndex);
      stepIndex = (stepIndex + 1) % 16;
    }
  }

  function clearTimer(): void {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function setMood(nextMood: MusicMood): void {
    if (nextMood === mood && (mood === "silent" || timerId !== null)) return;
    mood = nextMood;
    if (mood === "silent") {
      clearTimer();
      return;
    }
    stepIndex = 0;
    nextStepTime = ctx.currentTime + 0.02;
    tick();
    if (timerId === null) {
      timerId = setInterval(tick, POLL_MS);
    }
  }

  function duck(durationSec: number): void {
    const now = ctx.currentTime;
    const hold = Math.max(0.12, durationSec);
    musicBus.gain.cancelScheduledValues(now);
    musicBus.gain.setValueAtTime(Math.max(0.05, musicBus.gain.value), now);
    musicBus.gain.linearRampToValueAtTime(0.38, now + 0.04);
    musicBus.gain.linearRampToValueAtTime(1.0, now + hold);
  }

  function stop(): void {
    mood = "silent";
    clearTimer();
  }

  return {
    setMood,
    stop,
    duck,
    getMood: () => mood,
  };
}
