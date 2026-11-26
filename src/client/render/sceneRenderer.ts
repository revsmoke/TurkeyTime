import {
  ACT_META,
  PALETTE,
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from "../../shared/constants";
import type { EnemyEntity, GameState, PowerUpEntity, TurkeyEntity } from "../../shared/types";
import type { ArtAssets, FxSystem, RenderOptions } from "../contracts";
import { drawPortraitMedallion } from "./assets";
import { drawBackdrop, drawDecals, drawHazards, drawPostBroadcastFx } from "./backdrop";
import { computeCameraTarget, drawOffscreenEnemyPointers } from "./camera";
import { drawEnemy } from "./enemyRenderer";
import { drawProjectiles, drawSinglePowerUp } from "./fxRenderer";
import { drawHud } from "./hudRenderer";
import {
  boilJitter,
  drawComicText,
  drawContactShadow,
  drawStarburst,
  drawWobblyRect,
} from "./ink";
import { drawTurkey } from "./turkeyRenderer";

type RenderItem =
  | { y: number; kind: "turkey"; entity: TurkeyEntity }
  | { y: number; kind: "enemy"; entity: EnemyEntity }
  | { y: number; kind: "powerup"; entity: PowerUpEntity };

function drawActIntroCard(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  assets: ArtAssets,
): void {
  const meta = ACT_META[state.act];
  const uiBoil = Math.floor(state.boilTick / 2);

  ctx.save();
  ctx.fillStyle = "rgba(27, 17, 13, 0.52)";
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  const cardW = 680;
  const cardH = 220;
  const x = (STAGE_WIDTH - cardW) / 2;
  const y = (STAGE_HEIGHT - cardH) / 2;

  ctx.translate(STAGE_WIDTH / 2, STAGE_HEIGHT / 2);
  ctx.rotate(-0.02);
  ctx.translate(-STAGE_WIDTH / 2, -STAGE_HEIGHT / 2);

  drawWobblyRect(ctx, x, y, cardW, cardH, 22, uiBoil, {
    fill: PALETTE.creamNewsprint,
    strokeWidth: 5.5,
    hardShadow: 8,
    seed: 701,
    halftone: true,
  });

  drawStarburst(ctx, x + 90, y + cardH / 2, 66, 48, 12, state.boilTick, {
    fill: PALETTE.butterHighlight,
    strokeWidth: 3.5,
    seed: 709,
  });

  const portrait =
    meta.introSpeaker === "pilgrim" ? assets.portraitBossPilgrim : assets.portraitBossChef;
  drawPortraitMedallion(
    ctx,
    portrait,
    x + 90,
    y + cardH / 2,
    46,
    undefined,
    PALETTE.cranberryPunch,
  );

  drawComicText(ctx, "SATURDAY MORNING SPECIAL", x + 166, y + 48, {
    font: '700 18px "Fredoka", sans-serif',
    fill: PALETTE.cranberryPunch,
    strokeWidth: 0,
    shadowOffset: 0,
    align: "left",
  });

  drawComicText(ctx, meta.episodeTitle, x + 166, y + 98, {
    font: '700 42px "Bangers", "Impact", sans-serif',
    fill: PALETTE.pumpkinGold,
    strokeWidth: 6,
    shadowOffset: 3,
    align: "left",
  });

  drawComicText(ctx, meta.subtitle, x + 166, y + 144, {
    font: '700 22px "Fredoka", sans-serif',
    fill: PALETTE.inkCel,
    strokeWidth: 0,
    shadowOffset: 0,
    align: "left",
  });

  ctx.fillStyle = PALETTE.gravyUmber;
  ctx.font = '700 18px "Patrick Hand", "Comic Sans MS", cursive';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`"${meta.introQuote.slice(0, 56)}"`, x + 166, y + 184);
  ctx.restore();
}

export function renderGameFrame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  assets: ArtAssets,
  fx: FxSystem,
  opts: RenderOptions,
): void {
  const bigHead = opts.bigHead || state.chaosModifiers.includes("big_head");
  const isTurkeyTime = state.turkeyTimeTimer > 0;
  const showSlotBadge = state.players.length > 1;

  const cam = opts.camera ?? computeCameraTarget(state, opts.localPlayerId);

  // World pass with smooth camera + screen shake
  ctx.save();
  let shakeX = 0;
  let shakeY = 0;
  if (state.screenShake > 0.2) {
    const amp = Math.min(18, state.screenShake);
    shakeX = boilJitter(state.tick * 1.7 + 3, state.boilTick + state.tick, amp);
    shakeY = boilJitter(state.tick * 2.3 + 11, state.boilTick + state.tick, amp);
  }
  ctx.translate(-cam.x + shakeX, -cam.y + shakeY);

  // 1. Painted gouache arena backdrop + drifting leaves + Royale Broil Ring
  drawBackdrop(ctx, state, assets);

  // 2. Arena decals (gravy, cranberry, scorch, confetti)
  drawDecals(ctx, state);

  // 3. Ground-level hazards (gravy puddles, telegraphs, Royal Banquet Table)
  drawHazards(ctx, state, "ground");

  // 4. Grounded multiply contact shadows
  for (const pu of state.powerUps) {
    drawContactShadow(ctx, pu.x, pu.y + 22, 20, Math.sin(pu.bobPhase) * 6 + 6);
  }
  for (const p of state.players) {
    if (!p.alive && !p.downed) continue;
    drawContactShadow(ctx, p.x, p.y + 32, p.downed ? 36 : 38, p.downed ? 0 : p.bounceZ);
  }
  for (const e of state.enemies) {
    if (e.state === "pan_ejected") {
      drawContactShadow(ctx, e.x, e.y + 34, 18, 40);
    } else {
      const shadowR = e.kind === "boss_carvsey" ? 72 : Math.max(24, e.radius * 1.15);
      drawContactShadow(ctx, e.x, e.y + (e.kind === "boss_carvsey" ? 48 : 26), shadowR, 0);
    }
  }

  // 5. Y-sorted articulated entities (power-ups, turkeys, enemies)
  const items: RenderItem[] = [];
  for (const pu of state.powerUps) {
    items.push({ y: pu.y, kind: "powerup", entity: pu });
  }
  for (const p of state.players) {
    if (p.alive || p.downed) items.push({ y: p.y, kind: "turkey", entity: p });
  }
  for (const e of state.enemies) {
    items.push({ y: e.y, kind: "enemy", entity: e });
  }
  items.sort((a, b) => a.y - b.y);

  for (const item of items) {
    if (item.kind === "powerup") {
      drawSinglePowerUp(ctx, item.entity, state.boilTick);
    } else if (item.kind === "turkey") {
      drawTurkey(ctx, item.entity, state.boilTick, {
        bigHead,
        isLocal: opts.localPlayerId ? item.entity.id === opts.localPlayerId : item.entity.slot === 0,
        showSlotBadge,
        turkeyTime: isTurkeyTime,
      });
    } else {
      drawEnemy(ctx, item.entity, state.boilTick, bigHead);
    }
  }

  // 6. Overhead slamming hazards & Rotisserie Laser beams
  drawHazards(ctx, state, "overhead");

  // 7. Projectiles & directional motion smears
  drawProjectiles(ctx, state);

  // 8. VFX particles & comic onomatopoeia starbursts
  fx.render(ctx, state.boilTick);

  ctx.restore();

  // 8b. Hand-inked screen-edge arrows for any offscreen enemies in the bigger kitchen
  drawOffscreenEnemyPointers(ctx, state, cam);

  // 9. Post-broadcast TV FX & Turkey Time halftone speed lines
  drawPostBroadcastFx(ctx, state, opts.tvFx);

  // 10. Comic HUD Chrome
  drawHud(ctx, state, assets);

  // 11. Saturday Morning Episode Title Card during act transitions
  if (state.phase === "act_intro") {
    drawActIntroCard(ctx, state, assets);
  }
}
