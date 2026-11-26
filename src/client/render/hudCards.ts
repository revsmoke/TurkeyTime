import {
  CHARACTERS,
  PALETTE,
  POWERUP_INFO,
  TURKEY_DEFAULTS,
} from "../../shared/constants";
import type { GameState, TurkeyEntity } from "../../shared/types";
import type { ArtAssets } from "../contracts";
import { drawPortraitMedallion } from "./assets";
import {
  boilJitter,
  drawComicText,
  drawStarburst,
  drawWobblyRect,
} from "./ink";

function drawFeatherHeart(ctx: CanvasRenderingContext2D, x: number, y: number, filled: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.32);
  ctx.fillStyle = filled ? PALETTE.cranberryPunch : "rgba(27, 17, 13, 0.25)";
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 7.5, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (filled) {
    ctx.strokeStyle = PALETTE.butterHighlight;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(0, 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRoastOMeter(ctx: CanvasRenderingContext2D, cx: number, cy: number, hpRatio: number): void {
  const damageRatio = 1 - Math.max(0, Math.min(1, hpRatio));
  ctx.save();
  ctx.fillStyle = PALETTE.pumpkinGold;
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.creamNewsprint;
  ctx.beginPath();
  ctx.arc(cx, cy, 11, 0, Math.PI * 2);
  ctx.fill();

  const arcs: Array<[number, number, string]> = [
    [Math.PI * 0.85, Math.PI * 1.28, PALETTE.sageLeaf],
    [Math.PI * 1.28, Math.PI * 1.72, PALETTE.pumpkinGold],
    [Math.PI * 1.72, Math.PI * 2.15, PALETTE.cranberryPunch],
  ];
  for (const [a1, a2, col] of arcs) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, a1, a2);
    ctx.stroke();
  }

  const needleAngle = Math.PI * 0.85 + damageRatio * Math.PI * 1.3;
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needleAngle) * 9, cy + Math.sin(needleAngle) * 9);
  ctx.stroke();
  ctx.restore();
}

export function drawPlayerCard(
  ctx: CanvasRenderingContext2D,
  player: TurkeyEntity,
  assets: ArtAssets,
  state: GameState,
  x: number,
  y: number,
  alignRight: boolean,
  compact = false,
): void {
  const uiBoil = Math.floor(state.boilTick / 2);
  const profile = CHARACTERS[player.characterId];
  const radius = compact ? 22 : 30;
  const cardW = compact ? 178 : 254;
  const cardH = compact ? 54 : 80;
  const cardX = alignRight ? x - cardW : x;

  ctx.save();
  drawWobblyRect(ctx, cardX, y, cardW, cardH, 14, uiBoil, {
    fill: player.downed ? "#F2D1C9" : PALETTE.creamNewsprint,
    strokeWidth: 3.8,
    hardShadow: 4,
    seed: 11 + player.slot * 17,
    halftone: true,
  });

  const medX = alignRight ? x - radius - 8 : x + radius + 8;
  const medY = y + cardH / 2;
  const shakeX = player.hitFlashTimer > 0 ? boilJitter(91, state.boilTick, 4) : 0;
  const borderCol =
    state.turkeyTimeTimer > 0
      ? PALETTE.butterHighlight
      : player.hitFlashTimer > 0
        ? PALETTE.cranberryPunch
        : profile.accentColor;

  if (state.turkeyTimeTimer > 0 || player.cheerTimer > 0) {
    drawStarburst(ctx, medX, medY, radius + 12, radius + 4, 10, state.boilTick, {
      fill: PALETTE.butterHighlight,
      strokeWidth: 2.5,
      seed: 19 + player.slot,
    });
  }
  drawPortraitMedallion(ctx, assets.portraitsSquad, medX + shakeX, medY, radius, profile.portraitQuadrant, borderCol);

  const infoX = alignRight ? cardX + 12 : cardX + radius * 2 + 22;
  const label = compact ? `P${player.slot + 1} ${profile.shortName}` : player.name.slice(0, 12).toUpperCase();

  drawComicText(ctx, label, infoX, y + (compact ? 17 : 20), {
    font: `700 ${compact ? 14 : 16}px "Fredoka", sans-serif`,
    fill: PALETTE.inkCel,
    strokeWidth: 0,
    shadowOffset: 0,
    align: "left",
  });

  const heartSpacing = compact ? 15 : 19;
  for (let i = 0; i < player.maxHp; i++) {
    drawFeatherHeart(ctx, infoX + 8 + i * heartSpacing, y + (compact ? 38 : 44), i < player.hp);
  }

  if (!compact) {
    const dialBaseX = alignRight ? cardX + cardW - radius * 2 - 24 : cardX + cardW;
    drawRoastOMeter(ctx, dialBaseX - 60, y + 48, player.hp / Math.max(1, player.maxHp));

    const furyCx = dialBaseX - 24;
    const furyCy = y + 48;
    const ready = player.furyCooldown <= 0;
    const pct = ready ? 1 : Math.max(0, 1 - player.furyCooldown / TURKEY_DEFAULTS.furyCooldown);
    ctx.fillStyle = ready ? PALETTE.butterHighlight : "#D8CCB8";
    ctx.strokeStyle = PALETTE.inkCel;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(furyCx, furyCy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = ready ? PALETTE.cranberryPunch : profile.accentColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(furyCx, furyCy, 11.5, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
    ctx.stroke();

    drawComicText(ctx, ready ? "FURY" : `${Math.ceil(player.furyCooldown)}`, furyCx, furyCy + 1, {
      font: '700 10px "Fredoka", sans-serif',
      fill: PALETTE.inkCel,
      strokeWidth: 0,
      shadowOffset: 0,
    });

    if (player.activePowerUp) {
      const pu = POWERUP_INFO[player.activePowerUp];
      drawWobblyRect(ctx, cardX + 8, y + cardH + 6, 176, 24, 9, uiBoil, {
        fill: pu.color,
        strokeWidth: 2.8,
        hardShadow: 3,
        seed: 77,
      });
      const suffix = player.powerUpAmmo > 0 ? ` x${player.powerUpAmmo}` : ` ${Math.ceil(player.powerUpTimer)}s`;
      drawComicText(ctx, `${pu.short}${suffix}`, cardX + 96, y + cardH + 18, {
        font: '700 13px "Fredoka", sans-serif',
        fill: PALETTE.creamNewsprint,
        strokeWidth: 3.2,
        shadowOffset: 1,
      });
    }
  }
  ctx.restore();
}
