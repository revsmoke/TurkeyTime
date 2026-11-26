import {
  ACT_META,
  CHARACTERS,
  getComboRank,
  PALETTE,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  TURKEY_DEFAULTS,
} from "../../shared/constants";
import type { GameState } from "../../shared/types";
import type { ArtAssets } from "../contracts";
import { drawPortraitMedallion } from "./assets";
import { drawPlayerCard } from "./hudCards";
import { drawComicText, drawWobblyLine, drawWobblyRect } from "./ink";

function drawTopRibbon(ctx: CanvasRenderingContext2D, state: GameState): void {
  const uiBoil = Math.floor(state.boilTick / 2);
  const meta = ACT_META[state.act];
  const cx = STAGE_WIDTH / 2;

  ctx.save();
  ctx.translate(cx, 12);
  ctx.rotate(-0.015);
  drawWobblyRect(ctx, -184, 0, 368, 62, 16, uiBoil, {
    fill: PALETTE.creamNewsprint,
    strokeWidth: 4,
    hardShadow: 5,
    seed: 103,
    halftone: true,
  });

  const waveLabel =
    state.mode === "royale"
      ? `ROYALE • ${Math.ceil(state.royaleTimer)}s LEFT`
      : `EP. ${state.act} • WAVE ${state.wave}/${state.wavesInAct}`;

  drawComicText(ctx, waveLabel, 0, 17, {
    font: '700 14px "Fredoka", sans-serif',
    fill: PALETTE.cranberryPunch,
    strokeWidth: 0,
    shadowOffset: 0,
  });

  drawComicText(ctx, `${state.score.toLocaleString()} PTS`, 0, 42, {
    font: '700 28px "Bangers", "Impact", sans-serif',
    fill: PALETTE.pumpkinGold,
    strokeWidth: 5,
    shadowOffset: 2,
  });
  ctx.restore();

  if (state.combo >= 2) {
    const rank = getComboRank(state.combo);
    const scale = 1 + Math.min(0.28, state.combo * 0.008);
    ctx.save();
    ctx.translate(cx, 94);
    ctx.scale(scale, scale);
    drawWobblyRect(ctx, -112, -16, 224, 32, 12, uiBoil, {
      fill: rank.color,
      strokeWidth: 3.4,
      hardShadow: 4,
      seed: 119,
    });
    const light = rank.color === PALETTE.creamNewsprint || rank.color === PALETTE.butterHighlight;
    drawComicText(ctx, `x${state.combo} ${rank.label}!`, 0, 1, {
      font: '700 20px "Bangers", "Impact", sans-serif',
      fill: light ? PALETTE.inkCel : PALETTE.creamNewsprint,
      stroke: light ? PALETTE.creamNewsprint : PALETTE.inkCel,
      strokeWidth: 3.5,
      shadowOffset: 1,
    });
    ctx.restore();
  } else if (state.waveClearTimer > 0) {
    drawComicText(ctx, `${meta.episodeTitle} — NEXT WAVE!`, cx, 94, {
      font: '700 20px "Bangers", sans-serif',
      fill: PALETTE.butterHighlight,
      strokeWidth: 4.5,
      shadowOffset: 2,
    });
  }
}

function drawGravyGauge(ctx: CanvasRenderingContext2D, state: GameState): void {
  const uiBoil = Math.floor(state.boilTick / 2);
  const isActive = state.turkeyTimeTimer > 0;
  const pct = isActive
    ? Math.max(0, state.turkeyTimeTimer / TURKEY_DEFAULTS.turkeyTimeDuration)
    : Math.max(0, Math.min(1, state.ovenMeter / 100));
  const full = !isActive && pct >= 0.999;

  ctx.save();
  ctx.translate(22, STAGE_HEIGHT - 86);
  ctx.rotate(full ? Math.sin(state.elapsed * 16) * 0.035 : -0.025);

  if (full || isActive) {
    drawWobblyRect(ctx, -5, -5, 252, 70, 18, uiBoil, {
      fill: PALETTE.butterHighlight,
      strokeWidth: 0,
      seed: 201,
    });
  }

  drawWobblyRect(ctx, 0, 0, 242, 60, 16, uiBoil, {
    fill: "#B97A2E",
    strokeWidth: 4,
    hardShadow: 5,
    seed: 205,
  });

  const innerX = 12;
  const innerY = 26;
  const innerW = 218;
  const innerH = 22;
  ctx.fillStyle = PALETTE.inkEspresso;
  ctx.beginPath();
  ctx.roundRect(innerX, innerY, innerW, innerH, 9);
  ctx.fill();

  const fillW = innerW * pct;
  if (fillW > 4) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(innerX + 2, innerY + 2, Math.max(4, fillW - 4), innerH - 4, 7);
    ctx.clip();
    ctx.fillStyle = isActive || full ? PALETTE.butterHighlight : PALETTE.gravyUmber;
    ctx.fillRect(innerX, innerY, fillW, innerH);
    ctx.fillStyle = isActive || full ? PALETTE.pumpkinGold : "#8C5132";
    ctx.fillRect(innerX, innerY + 2 + Math.sin(state.elapsed * 7) * 1.25, fillW, 8);
    ctx.restore();
  }

  for (let i = 0; i < 3; i++) {
    const sx = 46 + i * 70;
    const rise = (state.elapsed * 22 + i * 9) % 18;
    drawWobblyLine(ctx, sx, -4 - rise * 0.4, sx + Math.sin(state.elapsed * 4 + i) * 6, -18 - rise * 0.5, uiBoil, 2.8, 220 + i, PALETTE.creamNewsprint);
  }

  const label = isActive
    ? `TURKEY TIME!! ${state.turkeyTimeTimer.toFixed(1)}s`
    : full
      ? "TURKEY TIME! [Q]"
      : `GRAVY GAUGE • ${Math.floor(pct * 100)}%`;

  drawComicText(ctx, label, 121, 14, {
    font: '700 18px "Bangers", "Impact", sans-serif',
    fill: full || isActive ? PALETTE.cranberryPunch : PALETTE.creamNewsprint,
    stroke: full || isActive ? PALETTE.creamNewsprint : PALETTE.inkCel,
    strokeWidth: 4,
    shadowOffset: 1,
  });
  ctx.restore();
}

function drawBossBar(ctx: CanvasRenderingContext2D, state: GameState, assets: ArtAssets): void {
  const boss = state.enemies.find((e) => e.kind === "boss_carvsey" && e.hp > 0);
  if (!boss) return;

  const uiBoil = Math.floor(state.boilTick / 2);
  const barW = 460;
  const bx = (STAGE_WIDTH - barW) / 2;
  const by = STAGE_HEIGHT - 76;
  const pct = Math.max(0, Math.min(1, boss.hp / Math.max(1, boss.maxHp)));

  ctx.save();
  drawWobblyRect(ctx, bx, by, barW, 54, 14, uiBoil, {
    fill: PALETTE.creamNewsprint,
    strokeWidth: 4,
    hardShadow: 5,
    seed: 301,
  });

  drawPortraitMedallion(ctx, assets.portraitBossChef, bx + 28, by + 27, 24, undefined, PALETTE.cranberryPunch);

  drawComicText(ctx, "CHEF GORDON CARVSEY • MEGA-ROASTER 9000", bx + 62, by + 16, {
    font: '700 16px "Bangers", "Impact", sans-serif',
    fill: PALETTE.cranberryPunch,
    strokeWidth: 0,
    shadowOffset: 0,
    align: "left",
  });

  const gx = bx + 62;
  const gy = by + 28;
  const gw = barW - 76;
  ctx.fillStyle = PALETTE.inkEspresso;
  ctx.beginPath();
  ctx.roundRect(gx, gy, gw, 16, 6);
  ctx.fill();

  ctx.fillStyle = (boss.weakPointTimer ?? 0) > 0 ? PALETTE.butterHighlight : PALETTE.cranberryPunch;
  ctx.beginPath();
  ctx.roundRect(gx + 2, gy + 2, Math.max(0, (gw - 4) * pct), 12, 4);
  ctx.fill();

  ctx.fillStyle = PALETTE.inkCel;
  ctx.fillRect(gx + gw * 0.33, gy, 3, 16);
  ctx.fillRect(gx + gw * 0.66, gy, 3, 16);
  ctx.restore();
}

function drawBanterPanel(ctx: CanvasRenderingContext2D, state: GameState, assets: ArtAssets): void {
  const b = state.banter;
  if (!b || b.timer <= 0) return;

  const uiBoil = Math.floor(state.boilTick / 2);
  const w = 520;
  const h = 70;
  const x = (STAGE_WIDTH - w) / 2;
  const y = STAGE_HEIGHT - 160;

  ctx.save();
  drawWobblyRect(ctx, x, y, w, h, 18, uiBoil, {
    fill: PALETTE.creamNewsprint,
    strokeWidth: 4,
    hardShadow: 5,
    seed: 401,
  });

  let img = assets.portraitsSquad;
  let quad: 0 | 1 | 2 | 3 | undefined;
  let ring: string = PALETTE.pumpkinGold;
  if (b.speaker === "chef") {
    img = assets.portraitBossChef;
    ring = PALETTE.cranberryPunch;
  } else if (b.speaker === "pilgrim") {
    img = assets.portraitBossPilgrim;
    ring = PALETTE.sageLeaf;
  } else if (b.speaker === "cluck" || b.speaker === "tina" || b.speaker === "baron" || b.speaker === "dj") {
    quad = CHARACTERS[b.speaker].portraitQuadrant;
    ring = CHARACTERS[b.speaker].accentColor;
  }

  drawPortraitMedallion(ctx, img, x + 38, y + h / 2, 28, quad, ring);

  drawComicText(ctx, b.name.toUpperCase(), x + 78, y + 20, {
    font: '700 15px "Fredoka", sans-serif',
    fill: ring === PALETTE.creamNewsprint ? PALETTE.inkCel : ring,
    strokeWidth: 0,
    shadowOffset: 0,
    align: "left",
  });

  ctx.fillStyle = PALETTE.inkCel;
  ctx.font = '700 18px "Patrick Hand", "Comic Sans MS", cursive';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(b.text.slice(0, 62), x + 78, y + 46);
  ctx.restore();
}

function drawBroadcastBug(ctx: CanvasRenderingContext2D, state: GameState): void {
  const x = STAGE_WIDTH - 148;
  const y = STAGE_HEIGHT - 44;
  ctx.save();
  ctx.globalAlpha = 0.72;
  drawWobblyRect(ctx, x, y, 130, 30, 8, Math.floor(state.boilTick / 3), {
    fill: PALETTE.inkEspresso,
    strokeWidth: 2.4,
    strokeColor: PALETTE.creamNewsprint,
    seed: 501,
  });

  if (Math.floor(state.elapsed * 2.2) % 2 === 0) {
    ctx.fillStyle = "#FF3B30";
    ctx.beginPath();
    ctx.arc(x + 15, y + 15, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = PALETTE.creamNewsprint;
  ctx.font = '700 13px "Fredoka", sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("TTV Ch. 11 • LIVE", x + 26, y + 15);
  ctx.restore();
}

export function drawHud(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  assets: ArtAssets,
): void {
  const players = state.players;
  if (players[0]) {
    drawPlayerCard(ctx, players[0], assets, state, 18, 14, false, false);
  }
  if (players.length === 2 && players[1]) {
    drawPlayerCard(ctx, players[1], assets, state, STAGE_WIDTH - 18, 14, true, false);
  } else if (players.length > 2) {
    for (let i = 1; i < players.length; i++) {
      const p = players[i]!;
      drawPlayerCard(ctx, p, assets, state, STAGE_WIDTH - 16, 12 + (i - 1) * 60, true, true);
    }
  }

  drawTopRibbon(ctx, state);
  drawGravyGauge(ctx, state);
  drawBossBar(ctx, state, assets);
  drawBanterPanel(ctx, state, assets);
  drawBroadcastBug(ctx, state);
}
