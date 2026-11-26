import { PALETTE } from "../../shared/constants";
import type { TurkeyEntity } from "../../shared/types";
import {
  boilJitter,
  drawComicText,
  drawFourPointGlint,
  drawWobblyEllipse,
  drawWobblyLine,
} from "./ink";

export function drawDownedGravyPot(
  ctx: CanvasRenderingContext2D,
  turkey: TurkeyEntity,
  boilTick: number,
): void {
  const wobble = Math.sin(turkey.bobPhase * 1.4) * 0.16;
  const hop = Math.abs(Math.sin(turkey.bobPhase * 1.4)) * 7;

  ctx.save();
  ctx.translate(turkey.x, turkey.y - hop);
  ctx.rotate(wobble);

  const kick = Math.sin(turkey.bobPhase * 2.8) * 10;
  drawWobblyEllipse(ctx, -18, -28, 10, 18, boilTick, { fill: PALETTE.cranberryPunch, strokeWidth: 3, seed: 301 });
  drawWobblyEllipse(ctx, 18, -28, 10, 18, boilTick, { fill: PALETTE.pumpkinGold, strokeWidth: 3, seed: 305 });
  drawWobblyLine(ctx, -10, -14, -14 - kick * 0.5, -44, boilTick, 4.5, 311, PALETTE.pumpkinGold);
  drawWobblyLine(ctx, 10, -14, 14 + kick * 0.5, -44, boilTick, 4.5, 315, PALETTE.pumpkinGold);
  drawWobblyEllipse(ctx, -15 - kick * 0.5, -47, 11, 5.5, boilTick, { fill: PALETTE.pumpkinGold, strokeWidth: 3, seed: 319 });
  drawWobblyEllipse(ctx, 15 + kick * 0.5, -47, 11, 5.5, boilTick, { fill: PALETTE.pumpkinGold, strokeWidth: 3, seed: 323 });

  drawWobblyEllipse(ctx, 0, 8, 32, 26, boilTick, {
    fill: "#C66B3D",
    strokeWidth: 4.5,
    seed: 331,
    celShadow: true,
    rimHighlight: true,
  });
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-33, 2, 7, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(33, 2, 7, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();

  drawWobblyEllipse(ctx, 0, -10, 29, 9, boilTick, {
    fill: PALETTE.gravyUmber,
    strokeWidth: 3.5,
    seed: 337,
  });
  ctx.restore();

  const pct = Math.max(0, Math.min(1, turkey.reviveProgress / 1.5));
  ctx.save();
  ctx.strokeStyle = "rgba(26, 16, 12, 0.55)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(turkey.x, turkey.y, 44, 0, Math.PI * 2);
  ctx.stroke();

  if (pct > 0.01) {
    ctx.strokeStyle = PALETTE.butterHighlight;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(turkey.x, turkey.y, 44, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
    ctx.stroke();
  }

  drawComicText(ctx, "BUMP TO REVIVE!", turkey.x, turkey.y - 68, {
    font: '700 18px "Bangers", sans-serif',
    fill: PALETTE.butterHighlight,
    strokeWidth: 4,
    shadowOffset: 2,
  });
  ctx.restore();
}

export function drawCharacterAccessory(
  ctx: CanvasRenderingContext2D,
  turkey: TurkeyEntity,
  boilTick: number,
): void {
  const wave = Math.sin(turkey.bobPhase * 1.5) * 4;

  if (turkey.characterId === "cluck") {
    ctx.save();
    ctx.fillStyle = PALETTE.sageLeaf;
    ctx.strokeStyle = PALETTE.inkCel;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-18, -19, 36, 10, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#3E623E";
    ctx.fillRect(-10, -17, 8, 6);
    ctx.fillRect(5, -16, 7, 5);
    drawWobblyLine(ctx, -17, -14, -35, -20 + wave, boilTick, 5.5, 401, PALETTE.sageLeaf);
    drawWobblyLine(ctx, -17, -11, -33, -9 - wave * 0.6, boilTick, 4.5, 405, "#3E623E");
    ctx.fillStyle = "#1E262C";
    ctx.beginPath();
    ctx.roundRect(1, -9, 16, 10, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PALETTE.butterHighlight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, -6);
    ctx.lineTo(10, -2);
    ctx.stroke();
    ctx.fillStyle = "#F27D24";
    ctx.strokeStyle = PALETTE.inkCel;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(19, 6);
    ctx.lineTo(35, 11);
    ctx.lineTo(33, 15);
    ctx.lineTo(18, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.sageLeaf;
    ctx.beginPath();
    ctx.arc(36, 13, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (turkey.characterId === "tina") {
    ctx.save();
    ctx.fillStyle = PALETTE.cranberryPunch;
    ctx.strokeStyle = PALETTE.inkCel;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-19, -18, 38, 9, 4);
    ctx.fill();
    ctx.stroke();
    drawWobblyLine(ctx, -18, -14, -40, -22 + wave, boilTick, 6, 421, PALETTE.cranberryPunch);
    drawWobblyLine(ctx, -18, -12, -37, -8 - wave, boilTick, 5, 425, PALETTE.cranberryPunch);
    ctx.restore();
    return;
  }

  if (turkey.characterId === "baron") {
    ctx.save();
    const curls: Array<[number, number, number]> = [
      [-14, -18, 9],
      [-2, -23, 10],
      [10, -19, 9],
      [-18, -7, 8],
      [-17, 3, 7],
    ];
    for (let i = 0; i < curls.length; i++) {
      const [cx, cy, r] = curls[i]!;
      drawWobblyEllipse(ctx, cx, cy, r, r * 0.85, boilTick, {
        fill: PALETTE.creamNewsprint,
        strokeWidth: 2.8,
        seed: 440 + i * 5,
        amp: 0.7,
      });
    }
    ctx.strokeStyle = PALETTE.butterHighlight;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(8, -3, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.inkCel;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawWobblyLine(ctx, 1, 5, -6, 22, boilTick, 2.2, 465, PALETTE.pumpkinGold);
    ctx.restore();
    return;
  }

  // DJ Drumstick: backwards teal-and-gold cap, funky shades, glowing retro headphones
  ctx.save();
  ctx.fillStyle = "#2CA6A4";
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, -14, 18, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.pumpkinGold;
  ctx.beginPath();
  ctx.roundRect(-30, -17, 18, 6.5, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#183B44";
  ctx.beginPath();
  ctx.roundRect(1, -9, 17, 9, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#62F2EE";
  ctx.fillRect(4, -7, 11, 3);
  drawWobblyEllipse(ctx, -10, -2, 7.5, 10, boilTick, {
    fill: PALETTE.butterHighlight,
    strokeWidth: 3,
    seed: 481,
    amp: 0.6,
  });
  ctx.fillStyle = "#2CA6A4";
  ctx.beginPath();
  ctx.arc(-10, -2, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawTornadoFunnel(
  ctx: CanvasRenderingContext2D,
  turkey: TurkeyEntity,
  boilTick: number,
): void {
  ctx.save();
  ctx.translate(turkey.x, turkey.y);
  for (let i = 0; i < 4; i++) {
    const ry = 12 + i * 4;
    const rx = 28 + i * 16;
    const yOff = 24 - i * 22;
    ctx.strokeStyle = i % 2 === 0 ? PALETTE.creamNewsprint : PALETTE.butterHighlight;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(boilJitter(500 + i, boilTick, 4), yOff, rx, ry * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPardonSealOrbit(
  ctx: CanvasRenderingContext2D,
  turkey: TurkeyEntity,
  boilTick: number,
): void {
  const angle = turkey.bobPhase * 0.9;
  ctx.save();
  ctx.strokeStyle = "rgba(255, 232, 124, 0.72)";
  ctx.lineWidth = 3.2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(turkey.x, turkey.y - 4, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 0; i < turkey.shieldHits; i++) {
    const a = angle + (i * Math.PI * 2) / Math.max(1, turkey.shieldHits);
    const sx = turkey.x + Math.cos(a) * 46;
    const sy = turkey.y - 4 + Math.sin(a) * 46;
    drawWobblyEllipse(ctx, sx, sy, 10, 10, boilTick, {
      fill: PALETTE.butterHighlight,
      strokeWidth: 2.8,
      seed: 550 + i,
      amp: 0.5,
    });
    drawFourPointGlint(ctx, sx, sy, 6, PALETTE.pumpkinGold);
  }
  ctx.restore();
}
