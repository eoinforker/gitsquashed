import { Stats, heatColumns, monthTotals } from "./stats";

/** The shapes a story backdrop can take. All of them are built from the contribution square. */
export type FieldKind = "tunnel" | "frame" | "rays" | "months" | "sweep" | "year";
export const KINDS: FieldKind[] = ["tunnel", "frame", "rays", "months", "sweep", "year"];

type Ink = number[];

/** A readable text colour made from an ink: the ink, lifted towards white. */
export const inkText = (ink: Ink) => `rgb(${ink.map((c) => Math.round(c + (255 - c) * 0.42)).join(", ")})`;

/** The calendar as a soft 53 x 7 picture, one byte per day, for the "year" backdrop. */
export function yearTexture(stats: Stats): { width: number; height: number; data: Uint8Array } {
  const cols = heatColumns(stats);
  const nx = cols.length;
  const at = (x: number, y: number) => Math.max(0, cols[Math.max(0, Math.min(nx - 1, x))][Math.max(0, Math.min(6, y))]) / 4;
  const data = new Uint8Array(nx * 7);
  for (let y = 0; y < 7; y++)
    for (let x = 0; x < nx; x++) {
      let sum = 0;
      let weight = 0;
      for (let dx = -3; dx <= 3; dx++)
        for (let dy = -2; dy <= 2; dy++) {
          const w = Math.exp(-(dx * dx) / 5 - (dy * dy) / 2.5);
          sum += at(x + dx, y + dy) * w;
          weight += w;
        }
      data[y * nx + x] = Math.round((sum / weight) * 255);
    }
  return { width: nx, height: 7, data };
}

/** Each month's share of the busiest month, January first. */
export function monthHeights(stats: Stats): number[] {
  const months = monthTotals(stats);
  const peak = Math.max(...months, 1);
  return months.map((m) => m / peak);
}

export const VERTEX = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

/**
 * One shader draws every backdrop. For each pixel a shape answers two questions: how lit is
 * it, and where along the colour cycle does it sit. Time slides the colours through the shape,
 * so the picture never stops moving.
 */
export const FRAGMENT = `
precision mediump float;
uniform vec2 res;
uniform float t;
uniform int kind;
uniform vec3 ink0;
uniform vec3 ink1;
uniform vec3 ink2;
uniform float months[12];
uniform float rays;
uniform sampler2D cal;

float sq(vec2 q) { q = abs(q); return pow(pow(q.x, 4.0) + pow(q.y, 4.0), 0.25); }
float stripes(float band, float sharp) { return pow(0.5 + 0.5 * cos(6.2832 * band), sharp); }

vec3 pal(float band) {
  float c = fract(band) * 3.0;
  float f = smoothstep(0.0, 1.0, fract(c));
  if (c < 1.0) return mix(ink0, ink1, f);
  if (c < 2.0) return mix(ink1, ink2, f);
  return mix(ink2, ink0, f);
}

void main() {
  vec2 uv = gl_FragCoord.xy / res;
  float u = uv.x;
  float v = 1.0 - uv.y;
  float a = res.y / res.x;
  float x = u - 0.5;
  float y = (v - 0.5) * a;
  float lit = 0.0;
  float band = 0.0;

  if (kind == 0) {
    // squares inside squares, falling away for ever
    float d = sq(vec2(x, y * 0.62)) + 0.012 * sin(v * 9.0 + t * 0.6);
    band = log(max(d, 0.0001)) * 3.0 - t * 0.22;
    lit = stripes(band, 1.3) * smoothstep(0.26, 0.5, d);
  } else if (kind == 1) {
    // one thick rounded-square outline that breathes
    float d = sq(vec2(x / 0.46, y / 0.74));
    band = d * 3.2 - t * 0.16;
    lit = smoothstep(0.3, 0.0, abs(d - 1.0 - 0.035 * sin(t * 0.7)));
  } else if (kind == 2) {
    // one ray per day of the longest streak
    float yy = y + 0.12 * a;
    float r = length(vec2(x, yy));
    float ang = atan(yy, x) / 6.2832 + 0.5 + t * 0.012;
    float k = fract(ang) * rays;
    float id = floor(k);
    float jitter = 0.55 + 0.45 * sin(id * 12.9898);
    band = r * 2.2 + id * 0.37 - t * 0.35;
    float reach = smoothstep(0.0, 1.0, clamp(t / 1.4, 0.0, 1.0));
    lit = pow(max(0.0, cos(6.2832 * (k - id - 0.5))), 5.0) * smoothstep(0.16 + 0.2 * jitter, 0.75, r) * reach;
  } else if (kind == 3) {
    // twelve columns, as tall as each month was busy
    float k = u * 12.0;
    float m = floor(min(k, 11.0));
    float h = 0.0;
    for (int i = 0; i < 12; i++) { if (float(i) == m) h = months[i]; }
    float grow = smoothstep(0.0, 1.0, clamp((t - m * 0.07) / 1.1, 0.0, 1.0));
    float height = (0.05 + 0.3 * h) * grow * (1.0 + 0.04 * sin(t * 1.1 + m));
    float across = pow(max(0.0, cos(3.1416 * (k - m - 0.5))), 1.6);
    band = (1.0 - v) * 3.4 + m * 0.21 - t * 0.18;
    lit = across * smoothstep(1.0 - height - 0.1, 1.0 - height + 0.04, v);
  } else if (kind == 4) {
    // a corner-to-corner sweep
    float tt = u * 0.9 + v * a * 0.55 + 0.09 * sin(u * 6.0 + v * 4.0 + t * 0.5);
    band = tt * 4.2 - t * 0.2;
    lit = smoothstep(0.74, 1.12, tt) * stripes(band, 1.2);
  } else {
    // the calendar itself, melted
    float bu = u + 0.07 * sin(v * 5.1 + u * 2.3 + t * 0.23);
    float bv = v + 0.12 * sin(u * 6.3 + 1.7 + t * 0.17);
    float level = texture2D(cal, vec2(bu, bv)).r + 0.2 * sin(u * 3.1 - v * 2.2 + 0.6 + t * 0.2) + 0.25;
    band = level * 5.0 - t * 0.08;
    lit = pow(0.5 + 0.5 * cos(6.2832 * (level * 1.25 + 0.05)), 1.6);
  }

  vec3 base = vec3(21.0, 20.0, 25.0) / 255.0;
  gl_FragColor = vec4(mix(base, pal(band), clamp(lit, 0.0, 1.0)), 1.0);
}
`;

/** Draws one repository's year as a small picture made of type, from its commits per week. */
export function paintWeeks(weeks: number[], inks: Ink[], seed: number, W = 480, H = 480): string {
  const peak = Math.max(...weeks, 1);
  const n = weeks.length;
  const soft = weeks.map((_, i) => {
    let sum = 0;
    let weight = 0;
    for (let d = -3; d <= 3; d++) {
      const w = Math.exp(-(d * d) / 4);
      sum += (weeks[Math.max(0, Math.min(n - 1, i + d))] / peak) * w;
      weight += w;
    }
    return sum / weight;
  });
  const sample = (u: number) => {
    const x = Math.max(0, Math.min(n - 1.001, u * (n - 1)));
    const i = Math.floor(x);
    return soft[i] * (1 - (x - i)) + soft[i + 1] * (x - i);
  };
  const p1 = (seed % 628) / 100;
  const p2 = ((seed >>> 7) % 628) / 100;
  const turn = (seed >>> 3) % 2 === 1;

  // Drawn as type: each cell is a character, denser where the ribbon is brighter.
  const RAMP = " .:-=+*#%@";
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "rgb(21, 20, 25)";
  ctx.fillRect(0, 0, W, H);
  const cols = 17;
  const cell = W / cols;
  const rows = Math.ceil(H / (cell * 1.25));
  ctx.font = `700 ${Math.round(cell * 1.55)}px "Courier Prime", ui-monospace, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const smooth = (t: number) => t * t * (3 - 2 * t);
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      let u = (col + 0.5) / cols;
      let v = (row + 0.5) / rows;
      if (turn) [u, v] = [v, u];
      const level = sample(u + 0.16 * Math.sin(v * 4.2 + p1)) * 0.9 + 0.3 * Math.sin(v * 3.1 + u * 2.4 + p2) + 0.35;
      const lit = Math.pow(0.5 + 0.5 * Math.cos(6.2832 * (level * 1.2 + 0.1)), 1.4);
      const char = RAMP[Math.min(RAMP.length - 1, Math.floor(lit * RAMP.length))];
      if (char === " ") continue;
      const cyc = ((((level * 3.2) % 1) + 1) % 1) * inks.length;
      const from = inks[Math.floor(cyc) % inks.length];
      const to = inks[(Math.floor(cyc) + 1) % inks.length];
      const mix = smooth(cyc - Math.floor(cyc));
      const glow = 0.75 + 0.25 * lit;
      ctx.fillStyle = `rgb(${[0, 1, 2].map((c) => Math.round((from[c] * (1 - mix) + to[c] * mix) * glow + 40 * (1 - glow))).join(",")})`;
      ctx.fillText(char, (col + 0.5) * cell, (row + 0.5) * cell * 1.25);
    }
  return canvas.toDataURL("image/png");
}
