import { PALETTE } from "../../shared/constants";
import type { EnemyEntity } from "../../shared/types";
import { drawBossCarvsey, drawPanEjected } from "./bossRenderer";
import {
  drawDizzyStars,
  drawFourPointGlint,
  drawWobblyEllipse,
  drawWobblyLine,
} from "./ink";

function drawSousChef(ctx: CanvasRenderingContext2D, e: EnemyEntity, boilTick: number, headScale: number): void {
  const fill = e.hitFlashTimer > 0 ? PALETTE.butterHighlight : PALETTE.creamNewsprint;
  drawWobblyEllipse(ctx, 0, 6, 24, 24, boilTick, { fill, strokeWidth: 4.5, seed: 101, celShadow: true, rimHighlight: true });
  ctx.fillStyle = PALETTE.inkCel;
  ctx.beginPath();
  ctx.arc(-4, 2, 2.5, 0, Math.PI * 2);
  ctx.arc(6, 2, 2.5, 0, Math.PI * 2);
  ctx.arc(-4, 12, 2.5, 0, Math.PI * 2);
  ctx.arc(6, 12, 2.5, 0, Math.PI * 2);
  ctx.fill();
  drawWobblyEllipse(ctx, 2, -12, 14, 5.5, boilTick, { fill: PALETTE.cranberryPunch, strokeWidth: 2.8, seed: 107 });

  ctx.save();
  ctx.translate(2, -23);
  ctx.scale(headScale, headScale);
  drawWobblyEllipse(ctx, 0, 0, 14, 13, boilTick, { fill: "#F6CEB2", strokeWidth: 3.8, seed: 111, celShadow: true });
  ctx.fillStyle = PALETTE.inkCel;
  ctx.beginPath();
  ctx.arc(4, -3, 2.6, 0, Math.PI * 2);
  ctx.arc(10, -3, 2.6, 0, Math.PI * 2);
  ctx.fill();
  drawWobblyLine(ctx, 0, -9, 13, -6, boilTick, 2.8, 115);
  drawWobblyLine(ctx, -4, 4, 15, 3, boilTick, 4, 117, PALETTE.inkEspresso);

  const toqueTilt = Math.sin(e.bobPhase * 1.8) * 0.16;
  ctx.save();
  ctx.translate(0, -11);
  ctx.rotate(toqueTilt);
  drawWobblyEllipse(ctx, -7, -15, 11, 10, boilTick, { fill, strokeWidth: 3.4, seed: 121 });
  drawWobblyEllipse(ctx, 7, -15, 11, 10, boilTick, { fill, strokeWidth: 3.4, seed: 125 });
  drawWobblyEllipse(ctx, 0, -20, 13, 12, boilTick, { fill, strokeWidth: 3.6, seed: 129, rimHighlight: true });
  ctx.fillStyle = fill;
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 3.2;
  ctx.fillRect(-12, -10, 24, 12);
  ctx.strokeRect(-12, -10, 24, 12);
  ctx.restore();
  ctx.restore();

  ctx.save();
  ctx.translate(16, 4);
  ctx.rotate(e.state === "telegraph" ? -0.35 : 0.08);
  ctx.fillStyle = PALETTE.pumpkinGold;
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(24, -2);
  ctx.lineTo(24, 3);
  ctx.lineTo(0, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  drawWobblyEllipse(ctx, -4, 0, 7, 7, boilTick, { fill: PALETTE.cranberryPunch, strokeWidth: 3, seed: 133 });
  ctx.restore();
}

function drawCasseroleBlob(ctx: CanvasRenderingContext2D, e: EnemyEntity, boilTick: number): void {
  const mini = e.kind === "mini_casserole";
  const r = mini ? 18 : 28;
  const fill = e.hitFlashTimer > 0 ? PALETTE.butterHighlight : "#719E59";

  drawWobblyEllipse(ctx, 0, 4, r, r * 0.82, boilTick, {
    fill,
    strokeWidth: 4.5,
    seed: 201,
    amp: 2.2,
    celShadow: true,
    rimHighlight: true,
  });
  for (let i = -2; i <= 2; i++) {
    drawWobblyEllipse(ctx, i * (r * 0.28), -r * 0.65, r * 0.22, r * 0.16, boilTick, {
      fill: "#C47A33",
      strokeWidth: 2.8,
      seed: 210 + i * 3,
      amp: 0.9,
    });
  }
  drawWobblyEllipse(ctx, -r * 0.26, -2, r * 0.28, r * 0.3, boilTick, { fill: PALETTE.creamNewsprint, strokeWidth: 2.6, seed: 221 });
  drawWobblyEllipse(ctx, r * 0.24, -4, r * 0.22, r * 0.24, boilTick, { fill: PALETTE.creamNewsprint, strokeWidth: 2.6, seed: 225 });
  ctx.fillStyle = PALETTE.inkCel;
  ctx.beginPath();
  ctx.arc(-r * 0.2 + Math.sin(e.bobPhase) * 2, -1, mini ? 2.5 : 3.5, 0, Math.PI * 2);
  ctx.arc(r * 0.26, -5 + Math.cos(e.bobPhase) * 2, mini ? 2.2 : 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawGelatinMold(ctx: CanvasRenderingContext2D, e: EnemyEntity, boilTick: number): void {
  const w = 28 + Math.sin(e.bobPhase * 2.4) * 3.5;
  const h = 25 - Math.sin(e.bobPhase * 2.4) * 2.8;
  ctx.save();
  ctx.fillStyle = e.hitFlashTimer > 0 ? PALETTE.butterHighlight : "rgba(130, 214, 92, 0.82)";
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-w, 16);
  ctx.quadraticCurveTo(-w * 0.9, -h, 0, -h);
  ctx.quadraticCurveTo(w * 0.9, -h, w, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = PALETTE.butterHighlight;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(-9, 2, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(10, 5, 5.5, 0, Math.PI * 2);
  ctx.stroke();

  drawWobblyEllipse(ctx, -6, -8, 5, 5.5, boilTick, { fill: PALETTE.creamNewsprint, strokeWidth: 2.4, seed: 251 });
  drawWobblyEllipse(ctx, 8, -8, 5, 5.5, boilTick, { fill: PALETTE.creamNewsprint, strokeWidth: 2.4, seed: 255 });
  ctx.fillStyle = PALETTE.inkCel;
  ctx.beginPath();
  ctx.arc(-5, -8, 2.2, 0, Math.PI * 2);
  ctx.arc(9, -8, 2.2, 0, Math.PI * 2);
  ctx.fill();
  drawWobblyLine(ctx, -13, -15, 0, -11, boilTick, 3, 259);
  drawWobblyLine(ctx, 15, -15, 2, -11, boilTick, 3, 261);
  ctx.restore();
}

function drawPilgrimMusketeer(ctx: CanvasRenderingContext2D, e: EnemyEntity, boilTick: number, headScale: number): void {
  const coat = e.hitFlashTimer > 0 ? PALETTE.butterHighlight : "#363842";
  drawWobblyEllipse(ctx, 0, 8, 22, 23, boilTick, { fill: coat, strokeWidth: 4.5, seed: 301, celShadow: true });
  ctx.fillStyle = PALETTE.creamNewsprint;
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-18, -6);
  ctx.lineTo(18, -6);
  ctx.lineTo(12, 6);
  ctx.lineTo(0, 2);
  ctx.lineTo(-12, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(0, -19);
  ctx.scale(headScale, headScale);
  drawWobblyEllipse(ctx, 0, 0, 13, 12, boilTick, { fill: "#F5CBB1", strokeWidth: 3.6, seed: 311 });
  ctx.fillStyle = PALETTE.inkCel;
  ctx.beginPath();
  ctx.arc(4, -2, 2.5, 0, Math.PI * 2);
  ctx.arc(10, -2, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#222126";
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 3.4;
  ctx.fillRect(-18, -11, 36, 5);
  ctx.strokeRect(-18, -11, 36, 5);
  ctx.fillRect(-12, -33, 24, 22);
  ctx.strokeRect(-12, -33, 24, 22);
  ctx.fillStyle = PALETTE.pumpkinGold;
  ctx.fillRect(-12, -17, 24, 6);
  ctx.strokeStyle = PALETTE.butterHighlight;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-4, -18, 8, 8);
  ctx.restore();

  ctx.fillStyle = "#8C5132";
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 3;
  ctx.fillRect(4, 2, 18, 7);
  ctx.strokeRect(4, 2, 18, 7);
  ctx.fillStyle = PALETTE.pumpkinGold;
  ctx.beginPath();
  ctx.moveTo(20, 1);
  ctx.lineTo(35, -5);
  ctx.lineTo(35, 13);
  ctx.lineTo(20, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawGravyBoat(ctx: CanvasRenderingContext2D, e: EnemyEntity, boilTick: number): void {
  const hull = e.hitFlashTimer > 0 ? PALETTE.butterHighlight : "#D8DEE3";
  for (const wx of [-16, 16]) {
    drawWobblyEllipse(ctx, wx, 18, 10, 10, boilTick, { fill: "#282423", strokeWidth: 3.5, seed: 350 + wx });
    ctx.fillStyle = PALETTE.pumpkinGold;
    ctx.beginPath();
    ctx.arc(wx, 18, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = hull;
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-26, 4);
  ctx.quadraticCurveTo(-22, 18, 0, 18);
  ctx.quadraticCurveTo(22, 18, 34, -4);
  ctx.lineTo(18, -2);
  ctx.lineTo(-20, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  drawWobblyEllipse(ctx, 2, -2, 20, 5.5, boilTick, { fill: PALETTE.gravyUmber, strokeWidth: 2.8, seed: 365 });
  ctx.fillStyle = PALETTE.cranberryPunch;
  ctx.fillRect(6, 4, 14, 5);
  drawWobblyLine(ctx, 24, -10, 28, -26 + Math.sin(e.bobPhase * 2) * 3, boilTick, 3, 371, PALETTE.creamNewsprint);
}

function drawKnifeNinja(ctx: CanvasRenderingContext2D, e: EnemyEntity, boilTick: number, headScale: number): void {
  const body = e.hitFlashTimer > 0 ? PALETTE.butterHighlight : "#26252B";
  drawWobblyEllipse(ctx, 0, 6, 20, 22, boilTick, { fill: body, strokeWidth: 4.5, seed: 401, celShadow: true });
  ctx.fillStyle = PALETTE.creamNewsprint;
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 3;
  ctx.fillRect(-10, -2, 20, 22);
  ctx.strokeRect(-10, -2, 20, 22);

  ctx.save();
  ctx.translate(2, -19);
  ctx.scale(headScale, headScale);
  drawWobblyEllipse(ctx, 0, 0, 13, 12, boilTick, { fill: body, strokeWidth: 3.8, seed: 411 });
  ctx.fillStyle = "#F5CBB1";
  ctx.fillRect(-2, -5, 13, 6);
  ctx.fillStyle = PALETTE.inkCel;
  ctx.beginPath();
  ctx.arc(3, -2, 2.2, 0, Math.PI * 2);
  ctx.arc(9, -2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.cranberryPunch;
  ctx.fillRect(-13, -10, 26, 5);
  drawWobblyLine(ctx, -13, -8, -28, -12 + Math.sin(e.bobPhase * 2) * 4, boilTick, 4, 417, PALETTE.cranberryPunch);
  ctx.restore();

  ctx.save();
  ctx.translate(14, 2);
  ctx.rotate(e.state === "telegraph" ? -0.9 : 0.25);
  ctx.fillStyle = "#E5ECEF";
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(36, -6);
  ctx.quadraticCurveTo(32, 5, 0, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (e.state === "telegraph") {
    drawFourPointGlint(ctx, 28, -6, 15 + Math.sin(e.bobPhase * 6) * 4, PALETTE.butterHighlight);
  }
  ctx.restore();
}

export function drawEnemy(
  ctx: CanvasRenderingContext2D,
  enemy: EnemyEntity,
  boilTick: number,
  bigHead = false,
): void {
  if (enemy.state === "pan_ejected") {
    drawPanEjected(ctx, enemy, boilTick);
    return;
  }

  if (enemy.kind === "gravy_boat" && enemy.state === "telegraph") {
    ctx.save();
    ctx.strokeStyle = PALETTE.cranberryPunch;
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(enemy.x, enemy.y);
    ctx.lineTo(enemy.targetX, enemy.targetY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  const slipTilt = enemy.slipTimer > 0 ? Math.sin(enemy.bobPhase * 5) * 0.42 : 0;
  const hop = Math.abs(Math.sin(enemy.bobPhase)) * (enemy.kind === "boss_carvsey" ? 4 : 6);
  const headScale = bigHead ? 1.55 : 1.0;

  ctx.save();
  ctx.translate(enemy.x, enemy.y - hop);
  ctx.rotate(slipTilt);
  ctx.scale(enemy.facing * enemy.squashX, enemy.squashY);

  switch (enemy.kind) {
    case "sous_chef":
      drawSousChef(ctx, enemy, boilTick, headScale);
      break;
    case "casserole_blob":
    case "mini_casserole":
      drawCasseroleBlob(ctx, enemy, boilTick);
      break;
    case "gelatin_mold":
      drawGelatinMold(ctx, enemy, boilTick);
      break;
    case "pilgrim_musketeer":
      drawPilgrimMusketeer(ctx, enemy, boilTick, headScale);
      break;
    case "gravy_boat":
      drawGravyBoat(ctx, enemy, boilTick);
      break;
    case "knife_ninja":
      drawKnifeNinja(ctx, enemy, boilTick, headScale);
      break;
    case "boss_carvsey":
      drawBossCarvsey(ctx, enemy, boilTick, headScale);
      break;
  }
  ctx.restore();

  if (enemy.freezeTimer > 0) {
    const r = enemy.radius + 10;
    ctx.save();
    ctx.fillStyle = "rgba(98, 242, 238, 0.38)";
    ctx.strokeStyle = PALETTE.inkCel;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(enemy.x - r, enemy.y - r - 6, r * 2, r * 2, 10);
    ctx.fill();
    ctx.stroke();
    drawFourPointGlint(ctx, enemy.x - r * 0.55, enemy.y - r * 0.55, 9, PALETTE.creamNewsprint);
    ctx.restore();
  }

  if (enemy.slipTimer > 0 || enemy.state === "stunned") {
    drawDizzyStars(ctx, enemy.x, enemy.y - enemy.radius - 22, 22, enemy.bobPhase);
  }

  if (enemy.kind !== "boss_carvsey" && enemy.hp > 0 && enemy.hp < enemy.maxHp) {
    const bw = Math.max(36, enemy.radius * 1.5);
    const pct = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
    const bx = enemy.x - bw / 2;
    const by = enemy.y - enemy.radius - 28;
    ctx.save();
    ctx.fillStyle = PALETTE.inkEspresso;
    ctx.fillRect(bx - 2, by - 2, bw + 4, 10);
    ctx.fillStyle = PALETTE.cranberryPunch;
    ctx.fillRect(bx, by, bw * pct, 6);
    ctx.restore();
  }
}
