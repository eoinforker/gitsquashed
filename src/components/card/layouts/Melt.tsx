import { useEffect, useState } from "react";
import { Stats, activeDays, fmt, heatColumns } from "@/lib/stats";
import { persona } from "@/lib/persona";
import { Arch, Grain, Wordmark } from "../parts";
import type { LayoutProps, Theme } from "../types";
import s from "./Melt.module.css";

/** The colours each colourway's ribbons run through, as red, green, blue. */
export const INKS: Record<Theme, number[][]> = {
  violet: [[124, 92, 255], [80, 220, 230], [255, 90, 120], [190, 230, 70]],
  pink: [[255, 110, 180], [255, 190, 70], [130, 100, 255], [90, 220, 210]],
  lime: [[200, 235, 60], [60, 200, 160], [120, 100, 255], [255, 120, 150]],
  sky: [[90, 150, 255], [120, 240, 220], [255, 120, 170], [150, 110, 255]],
  sun: [[255, 180, 40], [255, 80, 80], [120, 110, 255], [90, 220, 190]],
};

/**
 * Paints the contribution calendar as a soft contour map: each week is a column, each weekday
 * a row, busy stretches become bright rings. Returns a data URL so it survives image export.
 */
/** Pictures already painted for a set of stats, so a re-render or a colour flipped back is free. */
const painted = new WeakMap<Stats, Map<string, string>>();

export function paintYear(stats: Stats, theme: Theme, W = 1080, H = 800, fadeFrom = 0.92, seed = 0, grainy = true): string {
  const key = [theme, W, H, fadeFrom, seed, grainy].join(":");
  const kept = painted.get(stats) ?? new Map<string, string>();
  painted.set(stats, kept);
  const hit = kept.get(key);
  if (hit) return hit;
  const cols = heatColumns(stats);
  const nx = cols.length;
  const at = (x: number, y: number) => cols[Math.max(0, Math.min(nx - 1, x))][Math.max(0, Math.min(6, y))] / 4;

  // Blur the calendar so single days pool into shapes.
  const blur = (x: number, y: number) => {
    let sum = 0;
    let weight = 0;
    for (let dx = -3; dx <= 3; dx++)
      for (let dy = -2; dy <= 2; dy++) {
        const w = Math.exp(-(dx * dx) / 5 - (dy * dy) / 2.5);
        sum += at(x + dx, y + dy) * w;
        weight += w;
      }
    return sum / weight;
  };
  const grid = cols.map((_, x) => Array.from({ length: 7 }, (_, y) => blur(x, y)));
  const sample = (u: number, v: number) => {
    const x = Math.max(0, Math.min(nx - 1.001, u * (nx - 1)));
    const y = Math.max(0, Math.min(5.999, v * 6));
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const top = grid[x0][y0] * (1 - fx) + grid[x0 + 1][y0] * fx;
    const bottom = grid[x0][y0 + 1] * (1 - fx) + grid[x0 + 1][y0 + 1] * fx;
    return top * (1 - fy) + bottom * fy;
  };

  // The colour is soft, so it is worked out on a canvas a third the size and scaled up.
  // Only the grain needs every pixel.
  const S = 3;
  const w = Math.ceil(W / S);
  const h = Math.ceil(H / S);
  const small = document.createElement("canvas");
  small.width = w;
  small.height = h;
  const sctx = small.getContext("2d")!;
  const image = sctx.createImageData(w, h);
  const light = new Float32Array(w * h);
  const inks = INKS[theme];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  for (let py = 0; py < h; py++)
    for (let px = 0; px < w; px++) {
      const u = px / w;
      const v = py / h;
      // Bend the sampling so the bands swirl instead of sitting in a grid.
      const bu = u + 0.07 * Math.sin(v * 5.1 + u * 2.3 + seed * 1.7);
      const bv = v + 0.12 * Math.sin(u * 6.3 + 1.7 + seed * 2.3);
      // Odd seeds run the year top to bottom instead of left to right.
      const level = (seed % 2 ? sample(bv, bu) : sample(bu, bv)) + 0.2 * Math.sin(u * 3.1 - v * 2.2 + 0.6 + seed) + 0.25;
      // Ribbons: lit zones with dark gaps between, colours cycling inside each lit zone.
      const lit = Math.pow(0.5 + 0.5 * Math.cos(6.2832 * (level * 1.25 + 0.05)), 1.6);
      const turn = (((level * 5) % 1) + 1) % 1 * inks.length;
      const from = inks[Math.floor(turn) % inks.length];
      const to = inks[(Math.floor(turn) + 1) % inks.length];
      const mix = smooth(turn - Math.floor(turn));
      const fade = smooth(Math.min(1, Math.max(0, (fadeFrom - v) / 0.4)));
      const k = lit * fade;
      light[py * w + px] = k;
      const i = (py * w + px) * 4;
      for (let c = 0; c < 3; c++) {
        const base = [21, 20, 25][c];
        image.data[i + c] = base + ((from[c] * (1 - mix) + to[c] * mix) - base) * k;
      }
      image.data[i + 3] = 255;
    }
  sctx.putImageData(image, 0, 0);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(small, 0, 0, W, H);
  if (grainy) {
    // Film grain, baked in so it survives export: stronger where the picture is lit.
    const full = ctx.getImageData(0, 0, W, H);
    const data = full.data;
    for (let py = 0; py < H; py++) {
      const row = Math.min(h - 1, (py / S) | 0) * w;
      for (let px = 0; px < W; px++) {
        const grain = (Math.random() - 0.5) * (10 + 34 * light[row + Math.min(w - 1, (px / S) | 0)]);
        const i = (py * W + px) * 4;
        data[i] += grain;
        data[i + 1] += grain;
        data[i + 2] += grain;
      }
    }
    ctx.putImageData(full, 0, 0);
  }
  const url = canvas.toDataURL("image/jpeg", 0.93);
  kept.set(key, url);
  return url;
}

/** Dark card: the year melted into a contour map, the profile stamp on top, four facts below. */
const FIELD_H = { story: 1200, post: 800, square: 560 };
const STAMP = { story: 560, post: 430, square: 300 };

export default function Melt({ stats, username, theme, avatarUrl, format = "post" }: LayoutProps) {
  const [field, setField] = useState("");
  useEffect(() => setField(paintYear(stats, theme, 1080, FIELD_H[format])), [stats, theme, format]);
  const who = persona(stats);
  const languages = stats.topLanguages.slice(0, 3);

  return (
    <div className={s.root} data-format={format}>
      {field && <img className={s.field} src={field} alt="" />}
      <div className={s.stamp}>
        <Arch username={username} url={avatarUrl} size={STAMP[format]} />
      </div>

      <div className={s.facts}>
        <div>
          <span>contributions</span>
          <b className={s.big}>{fmt(stats.totalCommits)}</b>
          {stats.totalCommits > 0 && /^top/i.test(stats.commitRank) && <span className={s.small}>{stats.commitRank.toLowerCase()} of github, roughly</span>}
        </div>
        <div>
          <span>unofficial title</span>
          <b>{who.title}</b>
          {stats.mostActiveMonth.commits > 0 && <span className={s.small}>busiest month: {stats.mostActiveMonth.name.toLowerCase()}</span>}
        </div>
        <div>
          <span>longest streak</span>
          <b>{stats.longestStreak} days</b>
          <span className={s.small}>showed up {activeDays(stats)} days</span>
        </div>
        <div>
          <span>fluent in</span>
          {languages.length ? (
            <ol>
              {languages.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ol>
          ) : (
            <b>nothing yet</b>
          )}
        </div>
      </div>

      <footer className={s.foot}>
        <Wordmark size={54} />
        <span>
          @{username} · {stats.year}
        </span>
      </footer>
      <Grain dark />
    </div>
  );
}
