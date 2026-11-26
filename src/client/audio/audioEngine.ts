import type { AudioController } from "../contracts";
import type { GameEvent, GameEventType } from "../../shared/types";
import { playFoleyEvent, playUiClickSfx } from "./foleySfx";
import { createMusicScheduler, type MusicMood, type MusicScheduler } from "./musicLoop";

const MUSIC_BASE_GAIN = 0.26;
const SFX_BASE_GAIN = 0.55;

const DUCK_DURATIONS: Partial<Record<GameEventType, number>> = {
  turkey_time_ready: 0.45,
  turkey_time_start: 0.75,
  tables_turned: 0.55,
  fury: 0.4,
  wave_clear: 0.85,
  boss_ko: 1.0,
  boss_phase: 0.75,
};

interface AudioContextHost {
  AudioContext?: new () => AudioContext;
  webkitAudioContext?: new () => AudioContext;
}

function getAudioContextCtor(): (new () => AudioContext) | null {
  const host = globalThis as unknown as AudioContextHost;
  return host.AudioContext ?? host.webkitAudioContext ?? null;
}

export function createAudioController(): AudioController {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let musicGain: GainNode | null = null;
  let sfxGain: GainNode | null = null;
  let scheduler: MusicScheduler | null = null;

  let muted = false;
  let pendingMood: MusicMood = "silent";

  function applyMasterGain(): void {
    if (!ctx || !masterGain) return;
    const target = muted ? 0 : 1;
    masterGain.gain.setValueAtTime(target, ctx.currentTime);
  }

  function unlock(): void {
    if (!ctx) {
      const Ctor = getAudioContextCtor();
      if (!Ctor) return;

      try {
        ctx = new Ctor();
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-12, ctx.currentTime);
        compressor.knee.setValueAtTime(18, ctx.currentTime);
        compressor.ratio.setValueAtTime(6, ctx.currentTime);
        compressor.attack.setValueAtTime(0.004, ctx.currentTime);
        compressor.release.setValueAtTime(0.15, ctx.currentTime);

        masterGain = ctx.createGain();
        musicGain = ctx.createGain();
        sfxGain = ctx.createGain();

        musicGain.gain.setValueAtTime(MUSIC_BASE_GAIN, ctx.currentTime);
        sfxGain.gain.setValueAtTime(SFX_BASE_GAIN, ctx.currentTime);

        musicGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);

        applyMasterGain();
        scheduler = createMusicScheduler(ctx, musicGain);
        if (pendingMood !== "silent") {
          scheduler.setMood(pendingMood);
        }
      } catch {
        ctx = null;
        masterGain = null;
        musicGain = null;
        sfxGain = null;
        scheduler = null;
        return;
      }
    }

    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }
  }

  function isMuted(): boolean {
    return muted;
  }

  function setMuted(nextMuted: boolean): void {
    muted = nextMuted;
    applyMasterGain();
  }

  function toggleMute(): boolean {
    setMuted(!muted);
    return muted;
  }

  function setMusicMood(mood: MusicMood): void {
    pendingMood = mood;
    if (scheduler) {
      scheduler.setMood(mood);
    }
  }

  function playEvents(events: GameEvent[]): void {
    if (!ctx || !sfxGain || muted || events.length === 0) return;
    let maxDuck = 0;
    for (const event of events) {
      playFoleyEvent(ctx, sfxGain, event);
      const duckSec = DUCK_DURATIONS[event.type];
      if (duckSec !== undefined && duckSec > maxDuck) {
        maxDuck = duckSec;
      }
    }
    if (maxDuck > 0 && scheduler) {
      scheduler.duck(maxDuck);
    }
  }

  function playUiClick(): void {
    if (!ctx || !sfxGain || muted) return;
    playUiClickSfx(ctx, sfxGain);
  }

  return {
    unlock,
    isMuted,
    setMuted,
    toggleMute,
    setMusicMood,
    playEvents,
    playUiClick,
  };
}
