import {
  PALETTE,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from "../../shared/constants";
import type { GameState } from "../../shared/types";

export interface CameraPos {
  x: number;
  y: number;
}

const MAX_CAM_X = Math.max(0, WORLD_WIDTH - STAGE_WIDTH);
const MAX_CAM_Y = Math.max(0, WORLD_HEIGHT - STAGE_HEIGHT);

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function computeCameraTarget(
  state: GameState,
  localPlayerId?: string,
): CameraPos {
  const activePlayers = state.players.filter((p) => p.alive || p.downed);
  let focusX = WORLD_WIDTH / 2;
  let focusY = WORLD_HEIGHT / 2;

  if (state.mode === "local2p" && activePlayers.length > 1) {
    focusX =
      activePlayers.reduce((sum, p) => sum + p.x, 0) / activePlayers.length;
    focusY =
      activePlayers.reduce((sum, p) => sum + p.y, 0) / activePlayers.length;
  } else {
    const target =
      (localPlayerId
        ? state.players.find((p) => p.id === localPlayerId)
        : undefined) ??
      activePlayers[0] ??
      state.players[0];
    if (target) {
      focusX = target.x;
      focusY = target.y;
    }
  }

  return {
    x: clamp(focusX - STAGE_WIDTH / 2, 0, MAX_CAM_X),
    y: clamp(focusY - STAGE_HEIGHT / 2, 0, MAX_CAM_Y),
  };
}

export function stepCamera(
  current: CameraPos,
  target: CameraPos,
  dt: number,
): CameraPos {
  const alpha = 1 - Math.exp(-Math.max(0, dt) * 9.5);
  return {
    x: clamp(current.x + (target.x - current.x) * alpha, 0, MAX_CAM_X),
    y: clamp(current.y + (target.y - current.y) * alpha, 0, MAX_CAM_Y),
  };
}

export function drawOffscreenEnemyPointers(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cam: CameraPos,
): void {
  const padX = 34;
  const padY = 44;
  const minX = cam.x + 12;
  const maxX = cam.x + STAGE_WIDTH - 12;
  const minY = cam.y + 12;
  const maxY = cam.y + STAGE_HEIGHT - 12;
  const cx = STAGE_WIDTH / 2;
  const cy = STAGE_HEIGHT / 2;

  for (const e of state.enemies) {
    if (e.hp <= 0 || e.state === "pan_ejected") continue;
    if (e.x >= minX && e.x <= maxX && e.y >= minY && e.y <= maxY) continue;

    const sx = e.x - cam.x;
    const sy = e.y - cam.y;
    const ang = Math.atan2(sy - cy, sx - cx);
    const px = clamp(sx, padX, STAGE_WIDTH - padX);
    const py = clamp(sy, padY + 56, STAGE_HEIGHT - padY - 26);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);
    const isBoss = e.kind === "boss_carvsey";
    const size = isBoss ? 15 : 11;
    ctx.fillStyle = isBoss ? PALETTE.butterHighlight : PALETTE.cranberryPunch;
    ctx.strokeStyle = PALETTE.inkCel;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(size, 0);
    ctx.lineTo(-size * 0.75, -size * 0.72);
    ctx.lineTo(-size * 0.45, 0);
    ctx.lineTo(-size * 0.75, size * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
