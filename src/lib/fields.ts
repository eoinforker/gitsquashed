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

/** Ink colours for the hand-drawn marks on a stamp. */
export const MARKS = ["#c8402f", "#2757c4", "#2f7d3a", "#e0a52e", "#2f9a9a", "#7a4fc2", "#d9608f"];

/**
 * Draws one repository's year as a small stippled picture. Thousands of ink dots gather where
 * the repository was busy, a loose coloured line traces its commits week by week, and a ring
 * marks its busiest week. Returns a data URL; the same name always gives the same picture.
 */
export function paintWeeks(weeks: number[], seed: number, W = 480, H = 480): string {
  // a small repeatable random number source, so a stamp never changes between visits
  let state = seed || 1;
  const rand = () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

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
  const p1 = rand() * 6.28;
  const p2 = rand() * 6.28;
  const lean = 0.5 + rand();

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f3eee3";
  ctx.fillRect(0, 0, W, H);

  // the stipple: dots land where the year was busy, in a soft cloud around the middle
  const density = (u: number, v: number) => {
    const busy = sample(u + 0.1 * Math.sin(v * 4 + p1));
    const cloud = Math.exp(-(Math.pow((u - 0.5) * 1.3, 2) + Math.pow((v - 0.52) * 1.4, 2)) * 2.0);
    const ripple = 0.5 + 0.5 * Math.sin(u * 9 * lean + v * 7 + p2 + busy * 4);
    return Math.min(1, cloud * (0.25 + 0.95 * busy) * (0.45 + 0.75 * ripple) * 1.5);
  };
  ctx.fillStyle = "#16151b";
  for (let i = 0; i < 70000; i++) {
    const u = rand();
    const v = rand();
    if (rand() > Math.pow(density(u, v), 1.35)) continue;
    ctx.beginPath();
    ctx.arc(u * W, v * H, 0.8 + rand() * 1.1, 0, 6.2832);
    ctx.fill();
  }

  const pick = Math.floor(rand() * MARKS.length);
  const ink = (i: number) => MARKS[(pick + i * 2) % MARKS.length];
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // a loose line following the commits through the year
  ctx.strokeStyle = ink(0);
  ctx.lineWidth = W * 0.012;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const u = 0.06 + (i / 40) * 0.88;
    const x = u * W + (rand() - 0.5) * W * 0.012;
    const y = H * (0.86 - 0.62 * sample(u)) + (rand() - 0.5) * H * 0.02;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // a ring round the busiest week, with a dot inside
  const top = soft.indexOf(Math.max(...soft));
  const cx = (0.1 + (top / (n - 1)) * 0.8) * W;
  const cy = H * (0.2 + rand() * 0.12);
  ctx.strokeStyle = ink(1);
  ctx.lineWidth = W * 0.011;
  ctx.beginPath();
  for (let i = 0; i <= 26; i++) {
    const a = (i / 24) * 6.2832;
    const r = W * 0.085 * (0.88 + rand() * 0.24);
    const x = cx + Math.cos(a) * r * 1.35;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = ink(2);
  ctx.beginPath();
  ctx.ellipse(cx, cy, W * 0.035, W * 0.03, rand(), 0, 6.2832);
  ctx.fill();

  // a wash of colour, and one long thin line across everything
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = ink(3);
  ctx.beginPath();
  ctx.ellipse(W * (0.15 + rand() * 0.7), H * (0.55 + rand() * 0.3), W * 0.09, W * 0.05, rand() * 3, 0, 6.2832);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "#16151b";
  ctx.lineWidth = W * 0.004;
  ctx.beginPath();
  ctx.moveTo(W * (0.3 + rand() * 0.4), 0);
  ctx.bezierCurveTo(W * rand(), H * 0.35, W * rand(), H * 0.65, W * (0.2 + rand() * 0.6), H);
  ctx.stroke();

  return canvas.toDataURL("image/png");
}
