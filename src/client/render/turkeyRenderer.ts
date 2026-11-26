import {
  ARENA_BOUNDS,
  CHARACTERS,
  PALETTE,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from "../../shared/constants";
import type { GameState, TurkeyEntity } from "../../shared/types";
import {
  drawComicText,
  drawContactShadow,
  drawSmearCrescent,
  drawWobblyEllipse,
  drawWobblyLine,
} from "./ink";
import {
  drawCharacterAccessory,
  drawDownedGravyPot,
  drawPardonSealOrbit,
  drawTornadoFunnel,
} from "./turkeyAccessories";

export interface DrawTurkeyOptions {
  bigHead?: boolean;
  isLocal?: boolean;
  showSlotBadge?: boolean;
  turkeyTime?: boolean;
}

function drawWing(
  ctx: CanvasRenderingContext2D,
  turkey: TurkeyEntity,
  boilTick: number,
  isFront: boolean,
): void {
  const flap = Math.sin(turkey.bobPhase * 1.45 + (isFront ? 0 : Math.PI)) * (turkey.isMoving ? 0.52 : 0.16);
  const profile = CHARACTERS[turkey.characterId];
  ctx.save();
  ctx.translate(isFront ? -4 : 8, isFront ? 5 : 1);
  ctx.rotate((isFront ? -0.22 : 0.25) + flap);
  drawWobblyEllipse(ctx, isFront ? -8 : 8, 6, 20, 12, boilTick, {
    fill: isFront ? profile.plumageColor : "#562E1C",
    strokeWidth: 3.6,
    seed: isFront ? 61 : 65,
    celShadow: true,
  });
  if (turkey.characterId === "tina") {
    drawWobblyEllipse(ctx, isFront ? -24 : 24, 6, 13, 11, boilTick, {
      fill: PALETTE.cranberryPunch,
      strokeWidth: 3.5,
      seed: isFront ? 68 : 70,
      celShadow: true,
      rimHighlight: true,
    });
    ctx.fillStyle = PALETTE.creamNewsprint;
    ctx.fillRect(isFront ? -14 : 10, 0, 5, 12);
  }
  ctx.restore();
}

export function drawTurkey(
  ctx: CanvasRenderingContext2D,
  turkey: TurkeyEntity,
  boilTick: number,
  opts: DrawTurkeyOptions = {},
): void {
  if (!turkey.alive && !turkey.downed) return;
  if (turkey.downed) {
    drawDownedGravyPot(ctx, turkey, boilTick);
    return;
  }

  const profile = CHARACTERS[turkey.characterId];
  const isTurkeyTime = opts.turkeyTime ?? false;

  if (turkey.dashTimer > 0) {
    const dashAngle = Math.atan2(turkey.dashDirY, turkey.dashDirX);
    drawSmearCrescent(
      ctx,
      turkey.x,
      turkey.y - turkey.bounceZ,
      dashAngle,
      68,
      46,
      isTurkeyTime ? PALETTE.butterHighlight : PALETTE.creamNewsprint,
    );
  }

  if (turkey.characterId === "tina" && turkey.furyActiveTimer > 0) {
    drawTornadoFunnel(ctx, turkey, boilTick);
  }

  if (opts.isLocal) {
    ctx.save();
    ctx.strokeStyle = profile.accentColor;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(turkey.x, turkey.y + 30, 34, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  if (turkey.invulnTimer > 0 && Math.floor(turkey.invulnTimer * 18) % 2 === 0 && turkey.dashTimer <= 0) {
    ctx.globalAlpha = 0.45;
  }

  ctx.translate(turkey.x, turkey.y - turkey.bounceZ);
  ctx.scale(turkey.facing * turkey.squashX, turkey.squashY);

  if (isTurkeyTime) {
    drawWobblyEllipse(ctx, -6, -4, 52, 48, boilTick, {
      fill: "rgba(255, 232, 124, 0.42)",
      strokeWidth: 0,
      seed: 19,
      amp: 3.2,
    });
  }

  // 1. Scalloped 7-blade Tail Fan
  const fanSpread = turkey.dashTimer > 0 || isTurkeyTime || turkey.cheerTimer > 0 ? 1.12 : 0.92;
  const tailColors = [
    profile.plumageColor,
    PALETTE.pumpkinGold,
    PALETTE.cranberryPunch,
    isTurkeyTime ? PALETTE.butterHighlight : profile.accentColor,
    PALETTE.cranberryPunch,
    PALETTE.pumpkinGold,
    profile.plumageColor,
  ];
  for (let i = 0; i < tailColors.length; i++) {
    const t = (i / (tailColors.length - 1)) * 2 - 1;
    const angle = -2.25 + t * fanSpread + Math.sin(turkey.bobPhase) * 0.06;
    ctx.save();
    ctx.translate(-12, -3);
    ctx.rotate(angle);
    drawWobblyEllipse(ctx, 0, -35, 11.5, 28, boilTick, {
      fill: tailColors[i],
      strokeWidth: 3.6,
      seed: 20 + i * 7,
      amp: 1.0,
    });
    ctx.restore();
  }

  // 2. Pumping rubber-hose orange feet
  const stride = turkey.isMoving ? Math.sin(turkey.bobPhase) * 14 : Math.sin(turkey.bobPhase) * 2.5;
  const liftA = turkey.isMoving ? Math.max(0, Math.cos(turkey.bobPhase) * 6) : 0;
  const liftB = turkey.isMoving ? Math.max(0, -Math.cos(turkey.bobPhase) * 6) : 0;
  drawWobblyLine(ctx, -9, 18, -11 - stride * 0.5, 34 - liftA, boilTick, 4.2, 31, PALETTE.pumpkinGold);
  drawWobblyLine(ctx, 9, 18, 11 + stride * 0.5, 34 - liftB, boilTick, 4.2, 35, PALETTE.pumpkinGold);
  drawWobblyEllipse(ctx, -9 - stride * 0.5, 36 - liftA, 12, 5.2, boilTick, { fill: PALETTE.pumpkinGold, strokeWidth: 3.2, seed: 41 });
  drawWobblyEllipse(ctx, 13 + stride * 0.5, 36 - liftB, 12, 5.2, boilTick, { fill: PALETTE.pumpkinGold, strokeWidth: 3.2, seed: 45 });

  drawWing(ctx, turkey, boilTick, false);

  // 3. Plump cel-shaded body
  const bodyFill = turkey.hitFlashTimer > 0 ? PALETTE.creamNewsprint : profile.plumageColor;
  drawWobblyEllipse(ctx, 0, 2, 31, 28, boilTick, {
    fill: bodyFill,
    strokeWidth: 5,
    seed: 51,
    celShadow: true,
    rimHighlight: true,
  });

  // 4. Front flapping wing
  drawWing(ctx, turkey, boilTick, true);

  // 5-7. Head (1.65x in Big-Head mode), Eyes, Beak, Spring Snood & Signature Accessory
  const headScale = opts.bigHead ? 1.65 : 1.0;
  ctx.save();
  ctx.translate(18, -24);
  ctx.scale(headScale, headScale);

  drawWobblyEllipse(ctx, 0, 0, 18, 17, boilTick, {
    fill: bodyFill,
    strokeWidth: 4.5,
    seed: 71,
    celShadow: true,
    rimHighlight: true,
  });

  drawWobblyEllipse(ctx, 6, -3, 7.5, 9, boilTick, {
    fill: PALETTE.creamNewsprint,
    strokeWidth: 2.8,
    seed: 83,
    amp: 0.65,
  });
  const localAim = Math.cos(turkey.aimAngle) * turkey.facing;
  const pupilX = 8 + Math.max(-2, Math.min(2.5, localAim * 2.5));
  const pupilY = -3 + Math.sin(turkey.aimAngle) * 2.2;
  ctx.fillStyle = PALETTE.inkCel;
  ctx.beginPath();
  ctx.arc(pupilX, pupilY, 3.4, 0, Math.PI * 2);
  ctx.fill();
  drawWobblyLine(ctx, -2, -13, 15, turkey.cheerTimer > 0 ? -15 : -9, boilTick, 3, 87);

  const beakOpen = turkey.fireCooldown > 0.08 ? 4 : 0;
  ctx.fillStyle = PALETTE.pumpkinGold;
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(15, -4);
  ctx.lineTo(32, 1 - beakOpen * 0.5);
  ctx.lineTo(15, 6 + beakOpen);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(17, -2);
  ctx.rotate(turkey.snoodAngle);
  drawWobblyEllipse(ctx, 3, 10, 4.8, 10.5, boilTick, {
    fill: PALETTE.cranberryPunch,
    strokeWidth: 2.8,
    seed: 95,
    amp: 0.7,
  });
  ctx.restore();

  drawCharacterAccessory(ctx, turkey, boilTick);

  ctx.restore();
  ctx.restore();

  if (turkey.shieldHits > 0) {
    drawPardonSealOrbit(ctx, turkey, boilTick);
  }

  if (opts.showSlotBadge) {
    drawComicText(ctx, `P${turkey.slot + 1}`, turkey.x, turkey.y - (opts.bigHead ? 72 : 56), {
      font: '700 16px "Fredoka", sans-serif',
      fill: profile.accentColor,
      strokeWidth: 4,
      shadowOffset: 2,
    });
  }
}

// Pass 0 compatibility exports
export function drawArenaBackdrop(ctx: CanvasRenderingContext2D, boilTick: number): void {
  ctx.fillStyle = "#8C5132";
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  const padX = ARENA_BOUNDS.minX - 48;
  const padY = ARENA_BOUNDS.minY - 46;
  const clothW = ARENA_BOUNDS.maxX - ARENA_BOUNDS.minX + 96;
  const clothH = ARENA_BOUNDS.maxY - ARENA_BOUNDS.minY + 92;
  ctx.fillStyle = PALETTE.creamNewsprint;
  ctx.fillRect(padX, padY, clothW, clothH);
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 5;
  ctx.strokeRect(padX, padY, clothW, clothH);
  drawWobblyEllipse(ctx, 64, 240, 20, 10, Math.floor(boilTick / 2), { fill: PALETTE.pumpkinGold, strokeWidth: 3 });
}

export function drawHeroTurkey(ctx: CanvasRenderingContext2D, state: GameState): void {
  drawContactShadow(ctx, state.turkey.x, state.turkey.y + 32, 38, state.turkey.bounceZ);
  drawTurkey(ctx, state.turkey, state.boilTick, {
    bigHead: state.chaosModifiers.includes("big_head"),
    turkeyTime: state.turkeyTimeTimer > 0,
  });
}

export const drawIdleTurkey = drawHeroTurkey;
