import { PALETTE } from "../../shared/constants";
import type { GameState, HazardEntity } from "../../shared/types";
import {
  boilJitter,
  drawComicText,
  drawContactShadow,
  drawWobblyEllipse,
  drawWobblyLine,
} from "./ink";

function drawTelegraphRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  elapsed: number,
  label: string,
): void {
  const pulse = 0.72 + Math.sin(elapsed * 20) * 0.28;
  ctx.save();
  ctx.fillStyle = `rgba(201, 42, 62, ${(0.18 * pulse).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * 0.65, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = PALETTE.cranberryPunch;
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.lineDashOffset = -elapsed * 45;
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * 0.65, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = PALETTE.creamNewsprint;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 14, y);
  ctx.lineTo(x + 14, y);
  ctx.moveTo(x, y - 9);
  ctx.lineTo(x, y + 9);
  ctx.stroke();

  drawComicText(ctx, label, x, y - radius * 0.42, {
    font: '700 18px "Bangers", sans-serif',
    fill: PALETTE.butterHighlight,
    strokeWidth: 4,
    shadowOffset: 2,
  });
  ctx.restore();
}

function drawSingleHazard(
  ctx: CanvasRenderingContext2D,
  h: HazardEntity,
  state: GameState,
): void {
  const { boilTick, elapsed } = state;

  if (h.kind === "gravy_puddle") {
    ctx.save();
    drawWobblyEllipse(ctx, h.x, h.y, h.radius, h.radius * 0.6, boilTick, {
      fill: "#7D4424",
      strokeWidth: 3.5,
      seed: h.x * 0.5,
      amp: 1.6,
    });
    ctx.fillStyle = "rgba(244, 162, 54, 0.45)";
    ctx.beginPath();
    ctx.ellipse(h.x - h.radius * 0.2, h.y - h.radius * 0.12, h.radius * 0.55, h.radius * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const bx = h.x + Math.cos(i * 2.1 + h.x) * h.radius * 0.45;
      const by = h.y + Math.sin(i * 2.7 + h.y) * h.radius * 0.25;
      const br = 3 + ((elapsed * 9 + i * 2.4) % 5);
      ctx.strokeStyle = PALETTE.butterHighlight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (h.kind === "frying_pan") {
    if (h.telegraph > 0) {
      drawTelegraphRing(ctx, h.x, h.y, h.radius, elapsed, "SIZZLE!");
      return;
    }
    ctx.save();
    drawContactShadow(ctx, h.x, h.y + 8, h.radius * 1.05, 0);
    ctx.fillStyle = "#3E3835";
    ctx.strokeStyle = PALETTE.inkCel;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(h.x + h.radius * 0.55, h.y - 10, h.radius * 0.9, 20, 8);
    ctx.fill();
    ctx.stroke();

    drawWobblyEllipse(ctx, h.x, h.y, h.radius * 0.95, h.radius * 0.78, boilTick, {
      fill: "#2F2A28",
      strokeWidth: 5,
      seed: 401,
      celShadow: true,
      rimHighlight: true,
    });
    drawWobblyEllipse(ctx, h.x, h.y, h.radius * 0.72, h.radius * 0.56, boilTick, {
      fill: "#4A433F",
      strokeWidth: 2.5,
      seed: 407,
    });
    ctx.fillStyle = PALETTE.butterHighlight;
    ctx.fillRect(h.x - 10, h.y - 8, 20, 16);
    ctx.strokeStyle = PALETTE.inkCel;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(h.x - 10, h.y - 8, 20, 16);
    ctx.restore();
    return;
  }

  if (h.kind === "parade_balloon") {
    if (h.telegraph > 0) {
      drawContactShadow(ctx, h.x, h.y, h.radius * (1.2 - Math.min(0.6, h.telegraph * 0.45)), 0);
      drawTelegraphRing(ctx, h.x, h.y, h.radius, elapsed, "INCOMING FLOAT!");
      return;
    }
    ctx.save();
    drawContactShadow(ctx, h.x, h.y + 12, h.radius * 1.08, 0);
    drawWobblyEllipse(ctx, h.x, h.y - 6, h.radius * 0.96, h.radius * 0.76, boilTick, {
      fill: PALETTE.pumpkinGold,
      strokeWidth: 5.5,
      seed: 441,
      celShadow: true,
      rimHighlight: true,
    });
    drawWobblyEllipse(ctx, h.x - 18, h.y - 18, 12, 14, boilTick, { fill: PALETTE.creamNewsprint, strokeWidth: 3 });
    drawWobblyEllipse(ctx, h.x + 18, h.y - 18, 12, 14, boilTick, { fill: PALETTE.creamNewsprint, strokeWidth: 3 });
    ctx.fillStyle = PALETTE.inkCel;
    ctx.beginPath();
    ctx.arc(h.x - 16, h.y - 16, 4.5, 0, Math.PI * 2);
    ctx.arc(h.x + 16, h.y - 16, 4.5, 0, Math.PI * 2);
    ctx.fill();
    drawComicText(ctx, "BOING!", h.x, h.y + 18, {
      font: '700 22px "Bangers", sans-serif',
      fill: PALETTE.creamNewsprint,
      strokeWidth: 4,
    });
    ctx.restore();
    return;
  }

  if (h.kind === "rotisserie_laser") {
    const angle = h.angle ?? 0;
    const len = 760;
    const x2 = h.x + Math.cos(angle) * len;
    const y2 = h.y + Math.sin(angle) * len;

    ctx.save();
    if (h.telegraph > 0) {
      ctx.strokeStyle = "rgba(201, 42, 62, 0.85)";
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 12]);
      ctx.lineDashOffset = -elapsed * 90;
      ctx.beginPath();
      ctx.moveTo(h.x, h.y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.lineCap = "round";
      ctx.strokeStyle = PALETTE.inkCel;
      ctx.lineWidth = 30 + boilJitter(501, boilTick, 3);
      ctx.beginPath();
      ctx.moveTo(h.x, h.y);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.cranberryPunch;
      ctx.lineWidth = 22 + boilJitter(505, boilTick, 2.5);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.pumpkinGold;
      ctx.lineWidth = 13;
      ctx.stroke();

      ctx.strokeStyle = PALETTE.butterHighlight;
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (h.kind === "table_wave") {
    const angle = h.angle ?? Math.atan2(h.vy ?? 0, h.vx ?? 1);
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(angle);
    drawContactShadow(ctx, -4, 14, h.radius * 0.9, 0);
    for (let i = -2; i <= 2; i++) {
      drawWobblyLine(ctx, -28, i * 16, -68 - Math.abs(i) * 8, i * 16, boilTick, 3, 610 + i, PALETTE.butterHighlight);
    }
    ctx.fillStyle = PALETTE.gravyUmber;
    ctx.strokeStyle = PALETTE.inkCel;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(-24, -h.radius * 0.95, 48, h.radius * 1.9, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.creamNewsprint;
    ctx.beginPath();
    ctx.roundRect(-14, -h.radius * 0.85, 28, h.radius * 1.7, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.pumpkinGold;
    ctx.fillRect(-5, -h.radius * 0.82, 10, h.radius * 1.64);
    ctx.restore();
  }
}

export function drawHazards(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  layer: "ground" | "overhead" | "all" = "all",
): void {
  for (const h of state.hazards) {
    const isOverhead =
      h.kind === "rotisserie_laser" ||
      ((h.kind === "frying_pan" || h.kind === "parade_balloon") && h.telegraph <= 0);
    if (layer === "ground" && isOverhead) continue;
    if (layer === "overhead" && !isOverhead) continue;
    drawSingleHazard(ctx, h, state);
  }
}
