import { PALETTE } from "../../shared/constants";
import type { GameEvent } from "../../shared/types";
import type { ComicPopup, FxParticle, FxSystem } from "../contracts";
import { drawComicText, drawFourPointGlint, drawStarburst } from "./ink";

export { drawPowerUps, drawProjectiles, drawSinglePowerUp } from "./projectileRenderer";

const MAX_PARTICLES = 220;
const MAX_POPUPS = 22;

export function createFxSystem(): FxSystem {
  const particles: FxParticle[] = [];
  const popups: ComicPopup[] = [];

  const spawnBurst = (
    x: number,
    y: number,
    count: number,
    kind: FxParticle["kind"],
    colors: string[],
    speedMin: number,
    speedMax: number,
    sizeMin: number,
    sizeMax: number,
    lifeMin: number,
    lifeMax: number,
  ) => {
    for (let i = 0; i < count; i++) {
      if (particles.length >= MAX_PARTICLES) particles.shift();
      const angle = Math.random() * Math.PI * 2;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      const maxLife = lifeMin + Math.random() * (lifeMax - lifeMin);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (kind === "feather" || kind === "pan" ? 80 : 25),
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color: colors[i % colors.length] ?? PALETTE.butterHighlight,
        life: maxLife,
        maxLife,
        kind,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 10,
      });
    }
  };

  const spawnPopup = (text: string, x: number, y: number, color: string, scale = 1.0) => {
    if (popups.length >= MAX_POPUPS) popups.shift();
    popups.push({
      text,
      x,
      y,
      vy: -54,
      color,
      life: 0.95,
      maxLife: 0.95,
      scale,
      rotation: (Math.random() - 0.5) * 0.24,
    });
  };

  const ingestEvents = (events: GameEvent[]) => {
    for (const ev of events) {
      switch (ev.type) {
        case "shoot":
          spawnBurst(ev.x, ev.y, 3, "spark", [PALETTE.butterHighlight, PALETTE.creamNewsprint], 60, 140, 4, 7, 0.16, 0.26);
          break;
        case "dash":
          spawnBurst(ev.x, ev.y, 7, "feather", [PALETTE.gravyUmber, PALETTE.pumpkinGold, PALETTE.cranberryPunch], 70, 180, 7, 12, 0.35, 0.65);
          break;
        case "close_shave":
          spawnBurst(ev.x, ev.y, 8, "spark", [PALETTE.butterHighlight, "#FFFFFF"], 90, 210, 6, 10, 0.25, 0.45);
          spawnPopup(ev.text ?? "CLOSE SHAVE!", ev.x, ev.y - 24, PALETTE.butterHighlight, 1.05);
          break;
        case "fury":
          spawnBurst(ev.x, ev.y, 14, "feather", [PALETTE.butterHighlight, PALETTE.cranberryPunch, PALETTE.pumpkinGold], 120, 290, 8, 14, 0.45, 0.85);
          spawnPopup(ev.text ?? "GOBBLE-POW!", ev.x, ev.y - 34, PALETTE.pumpkinGold, 1.2);
          break;
        case "turkey_time_ready":
          spawnPopup(ev.text ?? "TURKEY TIME READY!", ev.x, ev.y - 44, PALETTE.butterHighlight, 1.25);
          break;
        case "turkey_time_start":
          spawnBurst(ev.x, ev.y, 26, "confetti", [PALETTE.butterHighlight, PALETTE.pumpkinGold, PALETTE.cranberryPunch, PALETTE.creamNewsprint], 140, 360, 7, 13, 0.6, 1.1);
          spawnPopup(ev.text ?? "TURKEY TIME!!", ev.x, ev.y - 48, PALETTE.butterHighlight, 1.45);
          break;
        case "tables_turned":
          spawnBurst(ev.x, ev.y, 12, "confetti", [PALETTE.pumpkinGold, PALETTE.creamNewsprint, PALETTE.butterHighlight], 100, 260, 7, 11, 0.45, 0.8);
          spawnPopup(ev.text ?? "TABLES TURNED!", ev.x, ev.y - 36, PALETTE.pumpkinGold, 1.22);
          break;
        case "enemy_hit":
          spawnBurst(ev.x, ev.y, 5, "spark", [PALETTE.butterHighlight, PALETTE.pumpkinGold], 80, 180, 5, 8, 0.18, 0.34);
          if (ev.text) spawnPopup(ev.text, ev.x, ev.y - 22, ev.color ?? PALETTE.butterHighlight, 0.92);
          break;
        case "enemy_ko":
          spawnBurst(ev.x, ev.y, 10, "smoke", [PALETTE.creamNewsprint, "#E3D6BF"], 60, 180, 10, 18, 0.35, 0.65);
          spawnBurst(ev.x, ev.y, 2, "pan", ["#CFD6DC"], 110, 200, 14, 18, 0.55, 0.9);
          spawnPopup(ev.text ?? "SERVED!", ev.x, ev.y - 28, ev.color ?? PALETTE.butterHighlight, 1.05);
          break;
        case "player_hit":
          spawnBurst(ev.x, ev.y, 10, "feather", [PALETTE.gravyUmber, PALETTE.cranberryPunch, PALETTE.pumpkinGold], 100, 240, 8, 14, 0.4, 0.8);
          spawnPopup(ev.text ?? "OUCH!", ev.x, ev.y - 30, PALETTE.cranberryPunch, 1.0);
          break;
        case "player_down":
          spawnBurst(ev.x, ev.y, 14, "gravy", [PALETTE.gravyUmber, PALETTE.pumpkinGold], 80, 200, 7, 13, 0.4, 0.75);
          spawnPopup(ev.text ?? "IN THE POT!", ev.x, ev.y - 38, PALETTE.cranberryPunch, 1.18);
          break;
        case "player_revive":
          spawnBurst(ev.x, ev.y, 16, "confetti", [PALETTE.butterHighlight, PALETTE.sageLeaf, PALETTE.creamNewsprint], 110, 260, 7, 11, 0.5, 0.9);
          spawnPopup(ev.text ?? "BACK IN ACTION!", ev.x, ev.y - 42, PALETTE.sageLeaf, 1.15);
          break;
        case "pickup":
          spawnBurst(ev.x, ev.y, 10, "spark", [PALETTE.butterHighlight, PALETTE.pumpkinGold], 70, 190, 6, 10, 0.3, 0.55);
          spawnPopup(ev.text ?? "POWER UP!", ev.x, ev.y - 34, ev.color ?? PALETTE.butterHighlight, 1.08);
          break;
        case "veto_reflect":
          spawnBurst(ev.x, ev.y, 9, "spark", [PALETTE.butterHighlight, PALETTE.creamNewsprint], 100, 230, 6, 11, 0.28, 0.5);
          spawnPopup(ev.text ?? "VETOED!", ev.x, ev.y - 28, PALETTE.butterHighlight, 1.15);
          break;
        case "wave_clear":
          spawnBurst(ev.x, ev.y, 24, "confetti", [PALETTE.butterHighlight, PALETTE.cranberryPunch, PALETTE.sageLeaf, PALETTE.pumpkinGold], 120, 320, 7, 12, 0.65, 1.2);
          spawnPopup(ev.text ?? "WAVE SERVED!", ev.x, ev.y - 30, PALETTE.butterHighlight, 1.3);
          break;
        case "boss_phase":
          spawnBurst(ev.x, ev.y, 18, "smoke", [PALETTE.cranberryPunch, PALETTE.pumpkinGold, PALETTE.creamNewsprint], 100, 260, 12, 22, 0.45, 0.85);
          spawnPopup(ev.text ?? "RAW!!", ev.x, ev.y - 54, PALETTE.cranberryPunch, 1.38);
          break;
        case "boss_ko":
          spawnBurst(ev.x, ev.y, 34, "confetti", [PALETTE.butterHighlight, PALETTE.pumpkinGold, PALETTE.cranberryPunch, PALETTE.sageLeaf], 140, 390, 8, 15, 0.8, 1.45);
          spawnBurst(ev.x, ev.y, 6, "pan", ["#CFD6DC"], 130, 270, 16, 22, 0.7, 1.2);
          spawnPopup(ev.text ?? "ORDER UP!!", ev.x, ev.y - 60, PALETTE.butterHighlight, 1.55);
          break;
        case "splat":
          spawnBurst(ev.x, ev.y, 8, "gravy", [ev.color ?? PALETTE.gravyUmber, PALETTE.pumpkinGold], 60, 160, 6, 11, 0.3, 0.6);
          break;
        case "shing":
          spawnBurst(ev.x, ev.y, 5, "spark", [PALETTE.butterHighlight, "#FFFFFF"], 80, 180, 6, 11, 0.2, 0.35);
          spawnPopup(ev.text ?? "*SHING!*", ev.x, ev.y - 26, PALETTE.creamNewsprint, 0.95);
          break;
        case "popcorn":
          spawnBurst(ev.x, ev.y, 10, "smoke", [PALETTE.creamNewsprint, PALETTE.butterHighlight], 90, 220, 8, 14, 0.3, 0.55);
          spawnPopup(ev.text ?? "POP!", ev.x, ev.y - 24, PALETTE.butterHighlight, 1.0);
          break;
        case "combo_up":
          if (ev.text) spawnPopup(ev.text, ev.x, ev.y - 36, ev.color ?? PALETTE.pumpkinGold, 1.1);
          break;
        case "act_start":
          break;
      }
    }
  };

  const update = (dt: number) => {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]!;
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.rotSpeed * dt;
      if (p.kind === "feather") {
        p.vx *= 0.94;
        p.vy = p.vy * 0.94 + 90 * dt;
      } else if (p.kind === "pan" || p.kind === "gravy") {
        p.vy += 320 * dt;
      } else if (p.kind === "smoke") {
        p.vx *= 0.92;
        p.vy *= 0.92;
        p.size += 12 * dt;
      } else {
        p.vx *= 0.95;
        p.vy *= 0.95;
      }
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i]!;
      pop.life -= dt;
      if (pop.life <= 0) {
        popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= 0.93;
    }
  };

  const render = (ctx: CanvasRenderingContext2D, boilTick: number) => {
    for (const p of particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      if (p.kind === "feather") {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = PALETTE.inkCel;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === "smoke") {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = PALETTE.inkCel;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === "spark") {
        drawFourPointGlint(ctx, 0, 0, p.size, p.color);
      } else if (p.kind === "pan") {
        ctx.fillStyle = "#CFD6DC";
        ctx.strokeStyle = PALETTE.inkCel;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === "gravy") {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = PALETTE.inkCel;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = PALETTE.inkCel;
        ctx.lineWidth = 1.6;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
        ctx.strokeRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
      }
      ctx.restore();
    }

    for (const pop of popups) {
      const t = pop.life / pop.maxLife;
      const popScale = pop.scale * (t > 0.82 ? 0.8 + (1 - t) * 2.2 : 1.0);
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 2.4);
      ctx.translate(pop.x, pop.y);
      ctx.rotate(pop.rotation);
      ctx.scale(popScale, popScale);
      const halfW = Math.max(36, pop.text.length * 6.5);
      drawStarburst(ctx, 0, 0, halfW + 14, halfW * 0.62, 10, boilTick, {
        fill: pop.color,
        strokeWidth: 3.5,
        seed: pop.x * 0.2,
        halftone: true,
      });
      drawComicText(ctx, pop.text, 0, 1, {
        font: '700 22px "Bangers", "Impact", sans-serif',
        fill: PALETTE.creamNewsprint,
        strokeWidth: 5,
        shadowOffset: 2,
      });
      ctx.restore();
    }
  };

  const clear = () => {
    particles.length = 0;
    popups.length = 0;
  };

  return { particles, popups, ingestEvents, update, render, clear };
}
