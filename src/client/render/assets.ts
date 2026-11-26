import { PALETTE } from "../../shared/constants";
import type { ArtAssets } from "../contracts";

const ASSET_URLS: Record<Exclude<keyof ArtAssets, "loaded">, string> = {
  titleSplash: "/assets/art/title-splash.jpg",
  arenaDining: "/assets/art/arena-dining.jpg",
  arenaParade: "/assets/art/arena-parade.jpg",
  arenaPardon: "/assets/art/arena-pardon.jpg",
  portraitsSquad: "/assets/art/portraits-squad.jpg",
  portraitBossChef: "/assets/art/portrait-boss-chef.jpg",
  portraitBossPilgrim: "/assets/art/portrait-boss-pilgrim.jpg",
  cardEndBackdrop: "/assets/art/card-end-backdrop.jpg",
};

export function createEmptyAssets(): ArtAssets {
  return {
    titleSplash: null,
    arenaDining: null,
    arenaParade: null,
    arenaPardon: null,
    portraitsSquad: null,
    portraitBossChef: null,
    portraitBossPilgrim: null,
    cardEndBackdrop: null,
    loaded: false,
  };
}

function loadSingleImage(url: string, timeoutMs = 8000): Promise<HTMLImageElement | null> {
  if (typeof Image === "undefined") {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (img: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(img);
    };

    const img = new Image();
    const timer = window.setTimeout(() => finish(null), timeoutMs);

    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        finish(img);
      } else {
        finish(null);
      }
    };
    img.onerror = () => finish(null);
    img.decoding = "async";
    img.src = url;
  });
}

export async function loadArtAssets(): Promise<ArtAssets> {
  const keys = Object.keys(ASSET_URLS) as Array<Exclude<keyof ArtAssets, "loaded">>;
  const results = await Promise.all(keys.map((key) => loadSingleImage(ASSET_URLS[key])));

  const assets = createEmptyAssets();
  keys.forEach((key, index) => {
    assets[key] = results[index] ?? null;
  });
  assets.loaded = true;
  return assets;
}

export function drawPortraitMedallion(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  cx: number,
  cy: number,
  radius: number,
  quadrant?: 0 | 1 | 2 | 3,
  borderColor: string = PALETTE.pumpkinGold,
): void {
  ctx.save();

  // Hard offset comic drop shadow
  ctx.fillStyle = PALETTE.inkEspresso;
  ctx.beginPath();
  ctx.arc(cx + 4, cy + 4, radius + 3, 0, Math.PI * 2);
  ctx.fill();

  // Outer accent ring
  ctx.fillStyle = borderColor;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
  ctx.fill();

  // Clip circular interior
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 1.5, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = PALETTE.creamNewsprint;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    let sx = 0;
    let sy = 0;
    let sw = iw;
    let sh = ih;

    if (quadrant !== undefined) {
      const col = quadrant % 2;
      const row = Math.floor(quadrant / 2);
      const halfW = iw / 2;
      const halfH = ih / 2;
      // Trim outer/center ink crossbars cleanly with 1.08x zoom
      const insetX = halfW * 0.04;
      const insetY = halfH * 0.04;
      sx = col * halfW + insetX;
      sy = row * halfH + insetY;
      sw = halfW - insetX * 2;
      sh = halfH - insetY * 2;
    }

    const zoom = 1.08;
    const drawSize = radius * 2 * zoom;
    ctx.drawImage(img, sx, sy, sw, sh, cx - drawSize / 2, cy - drawSize / 2, drawSize, drawSize);
  } else {
    // Crisp fallback silhouette badge
    ctx.fillStyle = PALETTE.gravyUmber;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, radius * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.cranberryPunch;
    ctx.beginPath();
    ctx.arc(cx + radius * 0.16, cy + radius * 0.12, radius * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Inner subtle ink ring + bold outer warm-black ink frame
  ctx.strokeStyle = PALETTE.inkCel;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = PALETTE.creamNewsprint;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 2.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}
