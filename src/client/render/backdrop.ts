import {
  ARENA_BOUNDS,
  PALETTE,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from "../../shared/constants";
import type { GameState } from "../../shared/types";
import type { ArtAssets } from "../contracts";
import {
  drawContactShadow,
  drawWobblyEllipse,
  drawWobblyLine,
  getHalftonePattern,
} from "./ink";

export { drawHazards } from "./hazards";

function drawFallbackArena(ctx: CanvasRenderingContext2D, act: 1 | 2 | 3): void {
  const padX = ARENA_BOUNDS.minX - 42;
  const padY = ARENA_BOUNDS.minY - 40;
  const w = ARENA_BOUNDS.maxX - ARENA_BOUNDS.minX + 84;
  const h = ARENA_BOUNDS.maxY - ARENA_BOUNDS.minY + 80;

  if (act === 1) {
    ctx.fillStyle = "#824A2C";
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.fillStyle = PALETTE.creamNewsprint;
    ctx.fillRect(padX, padY, w, h);
    ctx.fillStyle = "rgba(244, 162, 54, 0.2)";
    for (let x = padX; x < padX + w; x += 64) {
      for (let y = padY; y < padY + h; y += 64) {
        if ((Math.floor((x - padX) / 64) + Math.floor((y - padY) / 64)) % 2 === 0) {
          ctx.fillRect(x, y, Math.min(64, padX + w - x), Math.min(64, padY + h - y));
        }
      }
    }
  } else if (act === 2) {
    ctx.fillStyle = "#B89A78";
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.fillStyle = "#625C58";
    ctx.fillRect(padX, padY, w, h);
    ctx.strokeStyle = PALETTE.pumpkinGold;
    ctx.lineWidth = 6;
    ctx.setLineDash([28, 20]);
    ctx.beginPath();
    ctx.moveTo(padX + 20, WORLD_HEIGHT / 2);
    ctx.lineTo(padX + w - 20, WORLD_HEIGHT / 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    ctx.fillStyle = "#EDE1C8";
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.fillStyle = "#5B8A5B";
    ctx.fillRect(padX, padY, w, h);
    ctx.fillStyle = PALETTE.cranberryPunch;
    ctx.fillRect(padX, WORLD_HEIGHT / 2 - 92, w, 184);
    ctx.strokeStyle = PALETTE.butterHighlight;
    ctx.lineWidth = 5;
    ctx.strokeRect(padX + 4, WORLD_HEIGHT / 2 - 84, w - 8, 168);
  }

  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 5;
  ctx.strokeRect(padX, padY, w, h);
}

function drawDriftingLeaves(ctx: CanvasRenderingContext2D, elapsed: number, boilTick: number): void {
  const leafColors = [PALETTE.pumpkinGold, PALETTE.cranberryPunch, "#D97426", PALETTE.sageLeaf];
  const leafBoil = Math.floor(boilTick / 2);
  for (let i = 0; i < 12; i++) {
    const speedX = 24 + (i % 3) * 12;
    const x = ((i * 223 + elapsed * speedX) % (WORLD_WIDTH + 90)) - 45;
    const baseY = 95 + ((i * 113) % (WORLD_HEIGHT - 190));
    const y = baseY + Math.sin(elapsed * 1.4 + i * 1.7) * 26;
    const rot = elapsed * (0.7 + (i % 2) * 0.35) + i * 1.3;

    ctx.save();
    ctx.globalAlpha = 0.62;
    drawContactShadow(ctx, x + 8, y + 18, 10, 14);
    ctx.translate(x, y);
    ctx.rotate(rot);
    drawWobblyEllipse(ctx, 0, 0, 12, 6.5, leafBoil, {
      fill: leafColors[i % leafColors.length],
      strokeWidth: 2.2,
      seed: 200 + i * 13,
      amp: 0.6,
    });
    drawWobblyLine(ctx, -10, 0, 13, 0, leafBoil, 1.6, 250 + i);
    ctx.restore();
  }
}

function drawBroilRing(ctx: CanvasRenderingContext2D, state: GameState): void {
  const cx = WORLD_WIDTH / 2;
  const cy = WORLD_HEIGHT / 2;
  const r = Math.max(40, state.broilRingRadius);
  const pulse = Math.sin(state.elapsed * 8) * 4;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
  ctx.fillStyle = "rgba(201, 42, 62, 0.28)";
  ctx.fill("evenodd");

  ctx.strokeStyle = PALETTE.cranberryPunch;
  ctx.lineWidth = 10 + pulse * 0.4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = PALETTE.butterHighlight;
  ctx.lineWidth = 4;
  ctx.setLineDash([20, 14]);
  ctx.lineDashOffset = -state.elapsed * 65;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  assets: ArtAssets,
): void {
  const img =
    state.act === 1
      ? assets.arenaDining
      : state.act === 2
        ? assets.arenaParade
        : assets.arenaPardon;

  if (img && img.naturalWidth > 0) {
    ctx.drawImage(img, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  } else {
    drawFallbackArena(ctx, state.act);
  }

  ctx.fillStyle = "rgba(255, 244, 220, 0.08)";
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  drawDriftingLeaves(ctx, state.elapsed, state.boilTick);
  if (state.mode === "royale") {
    drawBroilRing(ctx, state);
  }
}

export function drawDecals(ctx: CanvasRenderingContext2D, state: GameState): void {
  const uiBoil = Math.floor(state.boilTick / 2);
  for (const d of state.decals) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(0.88, d.alpha));
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rotation);

    if (d.kind === "gravy") {
      drawWobblyEllipse(ctx, 0, 0, d.radius, d.radius * 0.62, uiBoil, {
        fill: PALETTE.gravyUmber,
        strokeWidth: 2.5,
        seed: d.x * 0.3,
        amp: 1.5,
      });
      ctx.fillStyle = "rgba(255, 232, 124, 0.45)";
      ctx.beginPath();
      ctx.ellipse(-d.radius * 0.28, -d.radius * 0.16, d.radius * 0.22, d.radius * 0.1, -0.3, 0, Math.PI * 2);
      ctx.fill();
      const bR = 3 + Math.abs(Math.sin(state.elapsed * 4 + d.x)) * 3.5;
      ctx.strokeStyle = PALETTE.butterHighlight;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(d.radius * 0.25, d.radius * 0.08, bR, 0, Math.PI * 2);
      ctx.stroke();
    } else if (d.kind === "cranberry") {
      drawWobblyEllipse(ctx, 0, 0, d.radius, d.radius * 0.68, uiBoil, {
        fill: PALETTE.cranberryPunch,
        strokeWidth: 2,
        seed: d.y * 0.4,
        amp: 2.1,
      });
      ctx.fillStyle = "#FF8FA3";
      ctx.beginPath();
      ctx.arc(-d.radius * 0.25, -d.radius * 0.15, d.radius * 0.16, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === "scorch") {
      ctx.fillStyle = "rgba(26, 16, 12, 0.55)";
      ctx.beginPath();
      ctx.ellipse(0, 0, d.radius, d.radius * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.inkEspresso;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, d.radius * 0.65, d.radius * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const colors = [PALETTE.pumpkinGold, PALETTE.cranberryPunch, PALETTE.sageLeaf, PALETTE.butterHighlight];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const dist = (0.25 + (i % 3) * 0.28) * d.radius;
        ctx.save();
        ctx.translate(Math.cos(a) * dist, Math.sin(a) * dist * 0.65);
        ctx.rotate(a * 1.7);
        ctx.fillStyle = colors[i % colors.length]!;
        ctx.fillRect(-4, -2.5, 8, 5);
        ctx.restore();
      }
    }
    ctx.restore();
  }
}

let cachedGrainCanvas: HTMLCanvasElement | null | undefined;

function getGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (cachedGrainCanvas === undefined) {
    if (typeof document === "undefined") {
      cachedGrainCanvas = null;
      return null;
    }
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const gctx = c.getContext("2d");
    if (gctx) {
      for (let i = 0; i < 220; i++) {
        gctx.fillStyle = i % 2 === 0 ? "rgba(27, 17, 13, 0.06)" : "rgba(255, 244, 220, 0.05)";
        gctx.fillRect((i * 37) % 64, (i * 53) % 64, 2, 2);
      }
    }
    cachedGrainCanvas = c;
  }
  return cachedGrainCanvas ? ctx.createPattern(cachedGrainCanvas, "repeat") : null;
}

export function drawPostBroadcastFx(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  tvFx: boolean,
): void {
  if (state.turkeyTimeTimer > 0) {
    ctx.save();
    const grad = ctx.createRadialGradient(
      STAGE_WIDTH / 2,
      STAGE_HEIGHT / 2,
      STAGE_HEIGHT * 0.34,
      STAGE_WIDTH / 2,
      STAGE_HEIGHT / 2,
      STAGE_WIDTH * 0.62,
    );
    grad.addColorStop(0, "rgba(255, 232, 124, 0)");
    grad.addColorStop(1, "rgba(244, 162, 54, 0.36)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

    const ht = getHalftonePattern(ctx);
    if (ht) {
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = ht;
      ctx.fillRect(0, 0, STAGE_WIDTH, 48);
      ctx.fillRect(0, STAGE_HEIGHT - 48, STAGE_WIDTH, 48);
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = "rgba(255, 232, 124, 0.55)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + (state.boilTick % 4) * 0.04;
      const r1 = 440 + (i % 3) * 36;
      ctx.beginPath();
      ctx.moveTo(STAGE_WIDTH / 2 + Math.cos(a) * r1, STAGE_HEIGHT / 2 + Math.sin(a) * r1);
      ctx.lineTo(STAGE_WIDTH / 2 + Math.cos(a) * 760, STAGE_HEIGHT / 2 + Math.sin(a) * 760);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (!tvFx) return;

  ctx.save();
  const grain = getGrainPattern(ctx);
  if (grain) {
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  }

  ctx.fillStyle = "rgba(27, 17, 13, 0.04)";
  for (let y = 0; y < STAGE_HEIGHT; y += 4) {
    ctx.fillRect(0, y, STAGE_WIDTH, 1.5);
  }

  const vignette = ctx.createRadialGradient(
    STAGE_WIDTH / 2,
    STAGE_HEIGHT / 2,
    STAGE_HEIGHT * 0.42,
    STAGE_WIDTH / 2,
    STAGE_HEIGHT / 2,
    STAGE_WIDTH * 0.64,
  );
  vignette.addColorStop(0, "rgba(27, 17, 13, 0)");
  vignette.addColorStop(1, "rgba(27, 17, 13, 0.24)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  ctx.restore();
}
