import { Stats, monthTotals } from "./stats";

/** The shapes a story backdrop can take. All of them are built from the contribution square. */
export type FieldKind = "tunnel" | "frame" | "rays" | "months" | "sweep";

type Ink = number[];

const TUNNEL_BANDS = 3;
/** Scale the tunnel by this much and it looks the same again, so it can zoom forever. */
export const TUNNEL_LOOP = Math.exp(1 / TUNNEL_BANDS);

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};
/** 1 below `from`, 0 above `to` (or the other way round when from > to). */
const step = (from: number, to: number, x: number) => smooth((x - from) / (to - from));
/** Distance from the centre of a rounded square: 1 on its edge. */
const square = (x: number, y: number) => Math.pow(Math.pow(Math.abs(x), 4) + Math.pow(Math.abs(y), 4), 0.25);

/**
 * Paints one backdrop as smooth glowing bands on the dark sheet and returns it as a data URL.
 * Each shape answers two questions for every pixel: how lit is it, and where along the
 * colour cycle does it sit.
 */
export function paintField(kind: FieldKind, inks: Ink[], stats: Stats, W = 360, H = 780): string {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(W, H);
  const a = H / W;
  const base = [21, 20, 25];

  const months = monthTotals(stats);
  const peak = Math.max(...months, 1);
  const rays = Math.max(9, Math.min(28, stats.longestStreak || 9));

  for (let py = 0; py < H; py++)
    for (let px = 0; px < W; px++) {
      const u = px / W;
      const v = py / H;
      const x = u - 0.5;
      const y = (v - 0.5) * a;
      let lit = 0;
      let band = 0;

      if (kind === "tunnel") {
        // Squares inside squares, spaced so that zooming in by TUNNEL_LOOP lands on the same picture.
        const d = square(x, y * 0.62);
        band = Math.log(Math.max(d, 0.0001)) * TUNNEL_BANDS;
        lit = Math.pow(0.5 + 0.5 * Math.cos(6.2832 * band), 1.3);
      } else if (kind === "frame") {
        // One thick rounded-square outline.
        const d = square(x / 0.46, y / 0.74);
        band = d * 3.2;
        lit = step(0.3, 0, Math.abs(d - 1));
      } else if (kind === "rays") {
        // One ray per day of the longest streak, thrown out from behind the number.
        const yy = y + 0.12 * a;
        const r = Math.sqrt(x * x + yy * yy);
        const angle = Math.atan2(yy, x) / 6.2832 + 0.5;
        const k = angle * rays;
        const jitter = 0.55 + 0.45 * Math.sin(Math.floor(k) * 12.9898) ;
        band = r * 2.2 + Math.floor(k) * 0.37;
        lit = Math.pow(Math.max(0, Math.cos(6.2832 * (k - Math.floor(k) - 0.5))), 5) * step(0.16 + 0.2 * jitter, 0.75, r);
      } else if (kind === "months") {
        // Twelve columns, January to December, as tall as the month was busy.
        const k = u * 12;
        const m = Math.min(11, Math.floor(k));
        const height = 0.05 + 0.3 * (months[m] / peak);
        const across = Math.pow(Math.max(0, Math.cos(3.1416 * (k - m - 0.5))), 1.6);
        band = (1 - v) * 3.4 + m * 0.21;
        lit = across * step(1 - height - 0.1, 1 - height + 0.04, v);
      } else {
        // A corner-to-corner sweep of soft diagonal bands.
        const t = u * 0.9 + v * a * 0.55 + 0.09 * Math.sin(u * 6 + v * 4);
        band = t * 4.2;
        lit = step(0.74, 1.12, t) * Math.pow(0.5 + 0.5 * Math.cos(6.2832 * band), 1.2);
      }

      const cycle = kind === "tunnel" ? band : band;
      const turn = (((cycle % 1) + 1) % 1) * inks.length;
      const from = inks[Math.floor(turn) % inks.length];
      const to = inks[(Math.floor(turn) + 1) % inks.length];
      const mix = smooth(turn - Math.floor(turn));
      const i = (py * W + px) * 4;
      for (let c = 0; c < 3; c++)
        image.data[i + c] = base[c] + (from[c] * (1 - mix) + to[c] * mix - base[c]) * lit;
      image.data[i + 3] = 255;
    }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

/** A readable text colour made from an ink: the ink, lifted towards white. */
export const inkText = (ink: Ink) => `rgb(${ink.map((c) => Math.round(c + (255 - c) * 0.42)).join(", ")})`;
