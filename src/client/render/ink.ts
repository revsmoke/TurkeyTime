import { PALETTE } from "../../shared/constants";

export interface Point2D {
  x: number;
  y: number;
}

// 8fps deterministic cel-boil jitter (stable per vertex + boilTick)
export function boilJitter(
  seed: number,
  boilTick: number,
  amp = 1.2,
): number {
  const n = Math.sin(seed * 127.1 + boilTick * 311.7) * 43758.5453;
  return ((n - Math.floor(n)) * 2 - 1) * amp;
}

// Grounded multiply shadow that shrinks softly with jump height z
export function drawContactShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  z = 0,
): void {
  const k = Math.max(0.45, 1 - z * 0.008);
  ctx.save();
  ctx.fillStyle = `rgba(27, 17, 13, ${(0.34 * k).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(x, y, r * k, r * 0.42 * k, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function traceWobblyClosedPath(
  ctx: CanvasRenderingContext2D,
  points: Point2D[],
  boilTick: number,
  seedOffset = 0,
  amp = 1.25,
): void {
  if (points.length < 3) return;
  const jittered = points.map((pt, i) => ({
    x: pt.x + boilJitter(seedOffset + i * 3.1, boilTick, amp),
    y: pt.y + boilJitter(seedOffset + i * 5.7 + 19, boilTick, amp),
  }));

  const count = jittered.length;
  const last = jittered[count - 1]!;
  const first = jittered[0]!;
  ctx.beginPath();
  ctx.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);

  for (let i = 0; i < count; i++) {
    const curr = jittered[i]!;
    const next = jittered[(i + 1) % count]!;
    ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) / 2, (curr.y + next.y) / 2);
  }
  ctx.closePath();
}

export function drawWobblyEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  boilTick: number,
  options: {
    fill?: string;
    strokeWidth?: number;
    strokeColor?: string;
    seed?: number;
    amp?: number;
    celShadow?: boolean;
    rimHighlight?: boolean;
  } = {},
): void {
  const segments = 12;
  const pts: Point2D[] = [];
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    pts.push({
      x: cx + Math.cos(angle) * rx,
      y: cy + Math.sin(angle) * ry,
    });
  }

  const seed = options.seed ?? 11;
  const amp = options.amp ?? 1.15;

  ctx.save();
  traceWobblyClosedPath(ctx, pts, boilTick, seed, amp);

  if (options.fill) {
    ctx.fillStyle = options.fill;
    ctx.fill();
  }

  if (options.celShadow || options.rimHighlight) {
    ctx.save();
    ctx.clip();

    if (options.celShadow) {
      ctx.fillStyle = "rgba(27, 17, 13, 0.22)";
      ctx.beginPath();
      ctx.ellipse(cx + rx * 0.24, cy + ry * 0.26, rx * 0.96, ry * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (options.rimHighlight) {
      ctx.strokeStyle = PALETTE.butterHighlight;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.14, cy - ry * 0.14, rx * 0.72, ry * 0.68, -0.35, Math.PI * 1.08, Math.PI * 1.62);
      ctx.stroke();
    }

    ctx.restore();
  }

  const strokeWidth = options.strokeWidth ?? 4.5;
  if (strokeWidth > 0) {
    traceWobblyClosedPath(ctx, pts, boilTick, seed, amp);
    ctx.strokeStyle = options.strokeColor ?? PALETTE.inkCel;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWobblyLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  boilTick: number,
  strokeWidth = 3,
  seed = 7,
  color: string = PALETTE.inkCel,
): void {
  const mx = (x1 + x2) / 2 + boilJitter(seed + 1, boilTick, 1.3);
  const my = (y1 + y2) / 2 + boilJitter(seed + 2, boilTick, 1.3);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x1 + boilJitter(seed + 3, boilTick, 0.8), y1 + boilJitter(seed + 4, boilTick, 0.8));
  ctx.quadraticCurveTo(mx, my, x2 + boilJitter(seed + 5, boilTick, 0.8), y2 + boilJitter(seed + 6, boilTick, 0.8));
  ctx.stroke();
  ctx.restore();
}

let cachedHalftone: CanvasPattern | null | undefined;

export function getHalftonePattern(
  ctx: CanvasRenderingContext2D,
): CanvasPattern | null {
  if (cachedHalftone !== undefined) return cachedHalftone;
  if (typeof document === "undefined") {
    cachedHalftone = null;
    return null;
  }
  const tile = document.createElement("canvas");
  tile.width = 16;
  tile.height = 16;
  const tctx = tile.getContext("2d");
  if (!tctx) {
    cachedHalftone = null;
    return null;
  }
  tctx.fillStyle = "rgba(27, 17, 13, 0.17)";
  tctx.beginPath();
  tctx.arc(4, 4, 2.2, 0, Math.PI * 2);
  tctx.arc(12, 12, 2.2, 0, Math.PI * 2);
  tctx.fill();
  cachedHalftone = ctx.createPattern(tile, "repeat");
  return cachedHalftone;
}

export function drawWobblyRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  boilTick: number,
  opts: {
    fill?: string;
    strokeWidth?: number;
    strokeColor?: string;
    hardShadow?: number;
    seed?: number;
    halftone?: boolean;
  } = {},
): void {
  const seed = opts.seed ?? 17;
  const jx = boilJitter(seed, boilTick, 0.65);
  const jy = boilJitter(seed + 5, boilTick, 0.65);
  const shadow = opts.hardShadow ?? 0;

  ctx.save();
  if (shadow > 0) {
    ctx.fillStyle = PALETTE.inkEspresso;
    ctx.beginPath();
    ctx.roundRect(x + shadow + jx * 0.5, y + shadow + jy * 0.5, w, h, radius);
    ctx.fill();
  }

  ctx.beginPath();
  ctx.roundRect(x + jx, y + jy, w, h, radius);
  if (opts.fill) {
    ctx.fillStyle = opts.fill;
    ctx.fill();
  }
  if (opts.halftone) {
    const pattern = getHalftonePattern(ctx);
    if (pattern) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = pattern;
      ctx.fillRect(x, y + h * 0.55, w, h * 0.5);
      ctx.restore();
    }
  }
  const sw = opts.strokeWidth ?? 4;
  if (sw > 0) {
    ctx.strokeStyle = opts.strokeColor ?? PALETTE.inkCel;
    ctx.lineWidth = sw;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.restore();
}

export function drawComicText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: {
    font?: string;
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    shadowOffset?: number;
    align?: CanvasTextAlign;
    baseline?: CanvasTextBaseline;
  } = {},
): void {
  const shadow = opts.shadowOffset ?? 3;
  ctx.save();
  ctx.font = opts.font ?? '700 24px "Bangers", "Impact", sans-serif';
  ctx.textAlign = opts.align ?? "center";
  ctx.textBaseline = opts.baseline ?? "middle";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (shadow > 0) {
    ctx.fillStyle = PALETTE.inkEspresso;
    ctx.fillText(text, x + shadow, y + shadow);
  }
  const sw = opts.strokeWidth ?? 5;
  if (sw > 0) {
    ctx.strokeStyle = opts.stroke ?? PALETTE.inkCel;
    ctx.lineWidth = sw;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = opts.fill ?? PALETTE.creamNewsprint;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawStarburst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  spikes: number,
  boilTick: number,
  opts: {
    fill?: string;
    strokeWidth?: number;
    seed?: number;
    halftone?: boolean;
  } = {},
): void {
  const seed = opts.seed ?? 31;
  const total = spikes * 2;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < total; i++) {
    const angle = (i / total) * Math.PI * 2 - Math.PI / 2;
    const baseR = i % 2 === 0 ? outerR : innerR;
    const r = baseR + boilJitter(seed + i * 2.7, boilTick, outerR * 0.06);
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  ctx.fillStyle = opts.fill ?? PALETTE.butterHighlight;
  ctx.fill();

  if (opts.halftone) {
    const pattern = getHalftonePattern(ctx);
    if (pattern) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = pattern;
      ctx.fillRect(cx - outerR, cy - outerR, outerR * 2, outerR * 2);
      ctx.restore();
    }
  }

  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = opts.strokeWidth ?? 4;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}

export function drawSmearCrescent(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  color: string = PALETTE.butterHighlight,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = color;
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -width * 0.55);
  ctx.quadraticCurveTo(-length * 0.45, -width * 0.72, -length, 0);
  ctx.quadraticCurveTo(-length * 0.45, width * 0.72, 0, width * 0.55);
  ctx.quadraticCurveTo(-length * 0.3, 0, 0, -width * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawFourPointGlint(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string = PALETTE.butterHighlight,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.24;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawDizzyStars(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  phase: number,
): void {
  for (let i = 0; i < 3; i++) {
    const a = phase * 3.8 + (i * Math.PI * 2) / 3;
    const sx = cx + Math.cos(a) * radius;
    const sy = cy + Math.sin(a) * radius * 0.38;
    drawFourPointGlint(ctx, sx, sy, 8.5, i % 2 === 0 ? PALETTE.butterHighlight : PALETTE.pumpkinGold);
  }
}
