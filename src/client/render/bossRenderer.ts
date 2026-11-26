import { PALETTE } from "../../shared/constants";
import type { EnemyEntity } from "../../shared/types";
import {
  drawComicText,
  drawStarburst,
  drawWobblyEllipse,
  drawWobblyLine,
  getHalftonePattern,
} from "./ink";

export function drawPanEjected(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  boilTick: number,
): void {
  const spin = e.bobPhase * 5.2;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(spin);

  drawWobblyEllipse(ctx, 0, 8, 36, 18, boilTick, {
    fill: "#CFD6DC",
    strokeWidth: 4.5,
    seed: 701,
    celShadow: true,
    rimHighlight: true,
  });
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-36, 6, 7, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(36, 6, 7, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();

  drawWobblyEllipse(ctx, 0, -4, 20, 14, boilTick, {
    fill: e.kind === "casserole_blob" || e.kind === "gelatin_mold" ? PALETTE.sageLeaf : "#E9C7B3",
    strokeWidth: 3.5,
    seed: 709,
  });
  drawWobblyLine(ctx, -12, -10, -26, -24, boilTick, 4, 715);
  drawWobblyLine(ctx, 12, -10, 26, -24, boilTick, 4, 719);
  drawWobblyEllipse(ctx, -18, 2, 7, 5, boilTick, { fill: PALETTE.sageLeaf, strokeWidth: 2.2, seed: 721 });
  drawWobblyEllipse(ctx, 19, 1, 7, 5, boilTick, { fill: PALETTE.sageLeaf, strokeWidth: 2.2, seed: 725 });
  ctx.restore();
}

export function drawBossCarvsey(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  boilTick: number,
  headScale: number,
): void {
  const phase = e.bossPhase ?? 1;
  const ovenFill = e.hitFlashTimer > 0 ? PALETTE.butterHighlight : "#3B3736";
  const glowColor = phase === 3 ? "#FF3B30" : phase === 2 ? PALETTE.pumpkinGold : "#F27D24";

  ctx.save();
  ctx.fillStyle = ovenFill;
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-62, -46, 124, 96, 16);
  ctx.fill();
  const ht = getHalftonePattern(ctx);
  if (ht) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = ht;
    ctx.fillRect(-62, 6, 124, 44);
    ctx.restore();
  }
  ctx.stroke();

  // Glowing oven-door grate
  ctx.fillStyle = glowColor;
  ctx.beginPath();
  ctx.roundRect(-42, -16, 84, 48, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 4;
  ctx.stroke();
  for (let gx = -28; gx <= 28; gx += 14) {
    drawWobblyLine(ctx, gx, -16, gx, 32, boilTick, 3, 510 + gx);
  }

  // Boxing oven-mitt fists
  const punch = Math.sin(e.bobPhase * 2) * 8;
  drawWobblyEllipse(ctx, -74, 6 + punch, 22, 18, boilTick, { fill: PALETTE.cranberryPunch, strokeWidth: 4.5, seed: 521, celShadow: true, rimHighlight: true });
  drawWobblyEllipse(ctx, 74, 6 - punch, 22, 18, boilTick, { fill: PALETTE.cranberryPunch, strokeWidth: 4.5, seed: 525, celShadow: true, rimHighlight: true });

  // Angry red-faced Chef Carvsey popping out top hatch in towering toque
  ctx.save();
  ctx.translate(0, -56);
  ctx.scale(headScale, headScale);
  drawWobblyEllipse(ctx, 0, -4, 24, 21, boilTick, { fill: "#E57A66", strokeWidth: 4.5, seed: 531, celShadow: true });
  drawWobblyEllipse(ctx, -8, -8, 6.5, 7, boilTick, { fill: PALETTE.creamNewsprint, strokeWidth: 2.6, seed: 533 });
  drawWobblyEllipse(ctx, 8, -8, 6.5, 7, boilTick, { fill: PALETTE.creamNewsprint, strokeWidth: 2.6, seed: 535 });
  ctx.fillStyle = PALETTE.inkCel;
  ctx.beginPath();
  ctx.arc(-7, -8, 2.8, 0, Math.PI * 2);
  ctx.arc(9, -8, 2.8, 0, Math.PI * 2);
  ctx.fill();
  drawWobblyLine(ctx, -16, -16, -2, -11, boilTick, 3.8, 537);
  drawWobblyLine(ctx, 16, -16, 2, -11, boilTick, 3.8, 539);
  drawWobblyLine(ctx, -14, 3, 14, 3, boilTick, 4.8, 541, PALETTE.inkEspresso);

  drawWobblyEllipse(ctx, -10, -34, 15, 13, boilTick, { fill: PALETTE.creamNewsprint, strokeWidth: 3.6, seed: 543 });
  drawWobblyEllipse(ctx, 10, -34, 15, 13, boilTick, { fill: PALETTE.creamNewsprint, strokeWidth: 3.6, seed: 545 });
  drawWobblyEllipse(ctx, 0, -42, 17, 15, boilTick, { fill: PALETTE.creamNewsprint, strokeWidth: 3.8, seed: 547, rimHighlight: true });
  ctx.restore();

  // Giant Spring-Loaded Red Pop-Up Meat Thermometer
  const critActive = (e.weakPointTimer ?? 0) > 0;
  const popHeight = critActive ? 42 + Math.sin(e.bobPhase * 8) * 5 : 14;
  drawWobblyLine(ctx, 36, -46, 36, -46 - popHeight, boilTick, 5.5, 555, "#CFD6DC");
  drawWobblyEllipse(ctx, 36, -54 - popHeight, 14, 10, boilTick, {
    fill: critActive ? PALETTE.butterHighlight : PALETTE.cranberryPunch,
    strokeWidth: 3.8,
    seed: 559,
  });

  if (critActive) {
    drawStarburst(ctx, 36, -60 - popHeight, 26, 15, 9, boilTick, { fill: PALETTE.butterHighlight, strokeWidth: 3, seed: 563 });
    drawComicText(ctx, "CRIT!!", 36, -60 - popHeight, {
      font: '700 18px "Bangers", sans-serif',
      fill: PALETTE.cranberryPunch,
      strokeWidth: 4,
      shadowOffset: 2,
    });
  }
  ctx.restore();
}
