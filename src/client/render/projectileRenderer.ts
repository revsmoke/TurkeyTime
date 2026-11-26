import { PALETTE, POWERUP_INFO } from "../../shared/constants";
import type { GameState, PowerUpEntity, ProjectileEntity } from "../../shared/types";
import {
  drawComicText,
  drawFourPointGlint,
  drawSmearCrescent,
  drawStarburst,
  drawWobblyEllipse,
} from "./ink";

function drawSingleProjectile(ctx: CanvasRenderingContext2D, p: ProjectileEntity, boilTick: number): void {
  const angle = Math.atan2(p.vy, p.vx);
  const speed = Math.hypot(p.vx, p.vy);

  if (speed > 260 && p.kind !== "bass_wave") {
    drawSmearCrescent(
      ctx,
      p.x,
      p.y,
      angle,
      Math.min(34, p.radius * 2.6),
      p.radius * 1.3,
      p.fromPlayer ? PALETTE.butterHighlight : PALETTE.cranberryPunch,
    );
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(
    p.kind === "drumstick_boomerang" || p.kind === "wishbone_blade" || p.kind === "butter_pat" || p.kind === "salt_shaker"
      ? p.rotation
      : angle,
  );

  switch (p.kind) {
    case "corn_kernel":
      ctx.fillStyle = PALETTE.butterHighlight;
      ctx.strokeStyle = PALETTE.inkCel;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;

    case "popcorn_burst":
      drawWobblyEllipse(ctx, -4, -3, 8, 8, boilTick, { fill: PALETTE.creamNewsprint, strokeWidth: 2.8, seed: 801 });
      drawWobblyEllipse(ctx, 5, -2, 8, 8, boilTick, { fill: PALETTE.butterHighlight, strokeWidth: 2.8, seed: 805 });
      drawWobblyEllipse(ctx, 0, 5, 8, 7, boilTick, { fill: PALETTE.creamNewsprint, strokeWidth: 2.8, seed: 809 });
      break;

    case "drumstick_boomerang":
      ctx.fillStyle = PALETTE.creamNewsprint;
      ctx.strokeStyle = PALETTE.inkCel;
      ctx.lineWidth = 3;
      ctx.fillRect(-14, -3, 14, 6);
      ctx.strokeRect(-14, -3, 14, 6);
      drawWobblyEllipse(ctx, 7, 0, 12, 8.5, boilTick, { fill: "#A35128", strokeWidth: 3.4, seed: 815, rimHighlight: true });
      break;

    case "yam_shell":
      drawWobblyEllipse(ctx, 0, 0, 14, 10, boilTick, { fill: "#D96626", strokeWidth: 3.6, seed: 821, celShadow: true, rimHighlight: true });
      drawFourPointGlint(ctx, -14, 0, 8, PALETTE.butterHighlight);
      break;

    case "bass_wave":
      ctx.strokeStyle = PALETTE.inkCel;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, -0.95, 0.95);
      ctx.stroke();
      ctx.strokeStyle = "#62F2EE";
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = PALETTE.butterHighlight;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(4, 0, p.radius * 0.72, -0.75, 0.75);
      ctx.stroke();
      break;

    case "cranberry_slug":
      ctx.fillStyle = PALETTE.cranberryPunch;
      ctx.strokeStyle = PALETTE.inkCel;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-10, -6.5, 20, 13, 4);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#FF8FA3";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-4, -5);
      ctx.lineTo(-4, 5);
      ctx.moveTo(4, -5);
      ctx.lineTo(4, 5);
      ctx.stroke();
      break;

    case "stuffing_grenade":
    case "cranberry_mortar":
      drawWobblyEllipse(ctx, 0, 0, p.radius, p.radius * 0.9, boilTick, {
        fill: p.kind === "cranberry_mortar" ? PALETTE.cranberryPunch : "#B87734",
        strokeWidth: 3.6,
        seed: 835,
        celShadow: true,
      });
      drawFourPointGlint(ctx, p.radius * 0.65, -p.radius * 0.65, 7, PALETTE.butterHighlight);
      break;

    case "wishbone_blade":
      ctx.strokeStyle = PALETTE.inkCel;
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-12, -10);
      ctx.quadraticCurveTo(10, 0, -12, 10);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.butterHighlight;
      ctx.lineWidth = 4.5;
      ctx.stroke();
      break;

    case "broth_glob":
      drawWobblyEllipse(ctx, 0, 0, p.radius, p.radius * 0.85, boilTick, { fill: "#7FA858", strokeWidth: 3, seed: 845 });
      break;

    case "butter_pat":
      ctx.fillStyle = PALETTE.butterHighlight;
      ctx.strokeStyle = PALETTE.inkCel;
      ctx.lineWidth = 3;
      ctx.fillRect(-8, -8, 16, 16);
      ctx.strokeRect(-8, -8, 16, 16);
      break;

    case "homing_baster":
      ctx.fillStyle = PALETTE.pumpkinGold;
      ctx.strokeStyle = PALETTE.inkCel;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-8, -5);
      ctx.lineTo(14, 0);
      ctx.lineTo(-8, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawWobblyEllipse(ctx, -10, 0, 6.5, 6.5, boilTick, { fill: PALETTE.cranberryPunch, strokeWidth: 2.8, seed: 851 });
      break;

    case "chef_flame":
      drawWobblyEllipse(ctx, 0, 0, p.radius * 1.15, p.radius * 0.82, boilTick, { fill: PALETTE.cranberryPunch, strokeWidth: 3, seed: 861 });
      drawWobblyEllipse(ctx, 2, 0, p.radius * 0.62, p.radius * 0.45, boilTick, { fill: PALETTE.butterHighlight, strokeWidth: 0, seed: 863 });
      break;

    case "salt_shaker":
      ctx.fillStyle = PALETTE.creamNewsprint;
      ctx.strokeStyle = PALETTE.inkCel;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-7, -9, 14, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#B9C4CC";
      ctx.fillRect(-6, -11, 12, 6);
      ctx.strokeRect(-6, -11, 12, 6);
      break;
  }

  ctx.restore();
}

export function drawProjectiles(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (const p of state.projectiles) {
    drawSingleProjectile(ctx, p, state.boilTick);
  }
}

export function drawSinglePowerUp(
  ctx: CanvasRenderingContext2D,
  pu: PowerUpEntity,
  boilTick: number,
): void {
  const info = POWERUP_INFO[pu.kind];
  const bob = Math.sin(pu.bobPhase) * 6;
  const x = pu.x;
  const y = pu.y + bob;

  ctx.save();
  drawStarburst(ctx, x, y, 27 + Math.sin(pu.bobPhase * 2) * 3, 19, 10, boilTick, {
    fill: PALETTE.butterHighlight,
    strokeWidth: 2.8,
    seed: pu.x * 0.4,
  });

  drawWobblyEllipse(ctx, x, y, 18, 18, boilTick, {
    fill: info.color,
    strokeWidth: 3.8,
    seed: pu.y * 0.4,
    celShadow: true,
    rimHighlight: true,
  });

  const lightBg = pu.kind === "pardon_shield" || pu.kind === "wishbone_boomerang";
  drawComicText(ctx, info.short, x, y + 1, {
    font: '700 13px "Fredoka", sans-serif',
    fill: lightBg ? PALETTE.inkCel : PALETTE.creamNewsprint,
    stroke: lightBg ? PALETTE.creamNewsprint : PALETTE.inkCel,
    strokeWidth: 3,
    shadowOffset: 0,
  });
  ctx.restore();
}

export function drawPowerUps(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (const pu of state.powerUps) {
    drawSinglePowerUp(ctx, pu, state.boilTick);
  }
}
