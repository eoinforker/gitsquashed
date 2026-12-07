import { BRAND, YEAR } from "@/lib/brand";
import { BADGE_FONT } from "@/lib/badgeFont";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Font size that keeps `text` on one line inside `room`, as the cards do. */
const fit = (text: string, room: number, max: number) => Math.min(max, room / Math.max(1, text.length * 0.56));

export interface Face {
  handle: string;
  title: string;
  /** Label and value pairs along the bottom, or one plain line. */
  facts: [string, string][];
  line?: string;
  /** Paint the ribbons at full strength rather than as a quiet glow. */
  bold?: boolean;
  /** Every day of the year, to paint as ribbons behind the card. */
  ribbons?: { date: string; contributionCount: number }[];
  /** Every day of the year, to draw as squares in the bottom right. */
  days?: { date: string; contributionCount: number }[];
}

/** The year as a strip of squares, a column per week, brighter on busier days. */
function strip(days: NonNullable<Face["days"]>, ink: string, right: number, top: number): string {
  if (!days.length) return "";
  const step = 3.9;
  const counts = days.map((d) => d.contributionCount).filter((n) => n > 0).sort((a, b) => a - b);
  // Against a busy day rather than the busiest, so one huge day does not dim the rest.
  const busiest = Math.max(1, counts[Math.floor(counts.length * 0.9)] || 1);
  const offset = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const weeks = Math.ceil((offset + days.length) / 7);
  const x0 = right - weeks * step;
  return days
    .map((d, i) => {
      const at = offset + i;
      const n = d.contributionCount;
      const opacity = n === 0 ? 0.1 : Math.min(1, 0.35 + 0.65 * Math.sqrt(n / busiest));
      return `<rect x="${(x0 + Math.floor(at / 7) * step).toFixed(1)}" y="${(top + (at % 7) * step).toFixed(1)}" width="3.1" height="3.1" rx="0.8" fill="${ink}" opacity="${opacity.toFixed(2)}"/>`;
    })
    .join("");
}

/** The inks each colourway paints its ribbons in, so the foil spine stays the only rainbow. */
export const RIBBONS: Record<string, string[]> = {
  violet: ["#7a5cfa", "#b9a6ff", "#5b9bf0"],
  pink: ["#ff8fbe", "#ffb3d1", "#ff5a8a"],
  sun: ["#ffb627", "#ffd27a", "#ff8a3d"],
  sky: ["#5b9bf0", "#a8ccff", "#5fd3e6"],
  lime: ["#cfe544", "#dff59a", "#7fd65a"],
};

/**
 * The year as ribbons of light across the right of the card: a band per week, brighter in busy
 * weeks, leaning and blurred so they run together the way the story's backdrop does.
 */
function ribbons(days: NonNullable<Face["days"]>, w: number, h: number, inks: string[], bold: boolean): string {
  const from = w * (bold ? 0.5 : 0.6);
  if (days.length < 14) return "";
  const weeks: number[] = [];
  days.forEach((d, i) => {
    const k = Math.floor(i / 7);
    weeks[k] = (weeks[k] || 0) + d.contributionCount;
  });
  const sorted = [...weeks].sort((a, b) => a - b);
  // Measured against a busy week rather than the busiest, so one huge week does not dim the rest.
  const busy = Math.max(1, sorted[Math.floor(sorted.length * 0.85)]);
  const span = w - from;
  const step = span / weeks.length;
  const bands = weeks
    .map((n, k) => {
      const strength = Math.min(1, Math.sqrt(n / busy));
      if (strength < 0.08) return "";
      const ink = inks[Math.floor(k / 3) % inks.length];
      return `<rect x="${(from + k * step).toFixed(1)}" y="-30" width="${(step * 1.6).toFixed(1)}" height="${h + 60}" fill="${ink}" opacity="${(bold ? 0.14 + 0.56 * strength : 0.08 + 0.3 * strength).toFixed(2)}"/>`;
    })
    .join("");
  return `<g mask="url(#${bold ? "fadeBold" : "fade"})" style="mix-blend-mode:screen"><g filter="url(#${bold ? "softBold" : "soft"})">${bands}</g></g>`;
}

const W = 440;
const H = 132;
const SPINE = 36;
const LEFT = SPINE + 22;
const ROOM = W - LEFT - 22;

/** The card every badge is drawn on: the dark sheen, the foil spine and its perforations. */
function card(label: string, defs: string, under: string, over: string): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">`,
    `<title>${esc(label)}</title>`,
    `<defs>`,
    `<style>@font-face{font-family:"gs";src:url(data:font/woff2;base64,${BADGE_FONT}) format("woff2");}text{font-family:"gs",-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;font-weight:700;}</style>`,
    `<clipPath id="card"><rect width="${W}" height="${H}" rx="16"/></clipPath>`,
    `<linearGradient id="foil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8a4ff"/><stop offset="0.28" stop-color="#8fe3ff"/><stop offset="0.55" stop-color="#ff9ec4"/><stop offset="0.8" stop-color="#d9f08f"/><stop offset="1" stop-color="#b8a4ff"/></linearGradient>`,
    `<linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b2a30"/><stop offset="0.45" stop-color="#15141a"/><stop offset="1" stop-color="#2a2718"/></linearGradient>`,
    defs,
    `</defs>`,
    `<g clip-path="url(#card)">`,
    `<rect width="${W}" height="${H}" fill="url(#sheen)"/>`,
    under,
    `<rect width="${SPINE}" height="${H}" fill="url(#foil)"/>`,
    `<line x1="${SPINE}" y1="3" x2="${SPINE}" y2="${H}" stroke="#15141a" stroke-width="5" stroke-dasharray="0.1 9" stroke-linecap="round"/>`,
    `<text transform="translate(${SPINE / 2 + 4} 12) rotate(90)" font-size="12" fill="#15141a">${BRAND} <tspan opacity="0.6">${YEAR}</tspan></text>`,
    over,
    `</g>`,
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="15.5" fill="none" stroke="#ffffff" stroke-opacity="0.08"/>`,
    `</svg>`,
  ].join("");
}

/** A small contributor card: the foil spine on the left, the title, and two numbers. */
export function draw(face: Face, ink: string, inks: string[]): string {
  const size = fit(face.title, ROOM, 34);
  const facts = face.facts
    .map(([label, value], i) => {
      const x = LEFT + i * 150;
      return (
        `<text x="${x}" y="98" font-size="8.5" letter-spacing="1.3" fill="${ink}" opacity="0.72">${esc(label.toUpperCase())}</text>` +
        `<text x="${x}" y="118" font-size="18" fill="${ink}">${esc(value)}</text>`
      );
    })
    .join("");
  const label = `${face.title}. ${face.facts.map(([l, v]) => `${v} ${l}`).join(", ")}`;
  const defs = [
    `<filter id="soft" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="7 16"/></filter>`,
    `<linearGradient id="fadeTo" x1="0" y1="0" x2="1" y2="0"><stop offset="0.62" stop-color="#000"/><stop offset="0.86" stop-color="#999"/><stop offset="1" stop-color="#fff"/></linearGradient>`,
    `<mask id="fade"><rect width="${W}" height="${H}" fill="url(#fadeTo)"/></mask>`,
    `<filter id="softBold" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="4 14"/></filter>`,
    `<linearGradient id="fadeToBold" x1="0" y1="0" x2="1" y2="0"><stop offset="0.5" stop-color="#000"/><stop offset="0.78" stop-color="#aaa"/><stop offset="1" stop-color="#fff"/></linearGradient>`,
    `<mask id="fadeBold"><rect width="${W}" height="${H}" fill="url(#fadeToBold)"/></mask>`,
  ].join("");
  const over = [
    `<text x="${LEFT}" y="27" font-size="8.5" letter-spacing="1.3" fill="${ink}" opacity="0.72">${esc(face.handle.toUpperCase())}</text>`,
    `<text x="${LEFT}" y="${(46 + size * 0.36).toFixed(1)}" font-size="${size.toFixed(1)}" letter-spacing="-0.6" fill="${ink}">${esc(face.title)}</text>`,
    `<rect x="${LEFT}" y="76" width="${ROOM}" height="1" fill="${ink}" opacity="0.4"/>`,
    face.line ? `<text x="${LEFT}" y="108" font-size="15" fill="${ink}" opacity="0.85">${esc(face.line)}</text>` : facts,
    face.days ? strip(face.days, ink, W - 22, 92) : "",
  ].join("");
  return card(label, defs, face.ribbons ? ribbons(face.ribbons, W, H, inks, !!face.bold) : "", over);
}

/** What a stamp carries: a keyword icon's own drawing, or a halftone print as a data URL. */
export type StampArt = { kind: "icon"; viewBox: string; inner: string } | { kind: "print"; href: string } | null;

export interface BackStamp {
  name: string;
  commits: number;
  /** Commits in each week of the year. */
  weeks: number[];
  /** The two inks its ribbons are painted in. */
  inks: number[][];
  seed: number;
  art: StampArt;
}

export interface Back {
  handle: string;
  stamps: BackStamp[];
  days: { date: string; contributionCount: number }[];
}

// A stamp is drawn at the size it has on the back of the card, then scaled down to the badge.
const SW = 118;
const SH = 153;
const SM = SW * 0.07;
const IW = SW - SM * 2;
const IH = SH - SM * 2;
const PALE = "#f6f1e4";
const DARK = "#0d0d11";
const n1 = (n: number) => n.toFixed(1);

/** The repository's year as ribbons: the weeks run up the stamp and the busy ones glow. */
function field(weeks: number[], inks: number[][], seed: number): string {
  const top = Math.max(1, ...weeks);
  const a = (seed % 7) * 0.9;
  const base = [17, 16, 21];
  const step = (IH * 1.5) / weeks.length;
  const bands = weeks
    .map((_, i) => {
      let sum = 0;
      let weight = 0;
      for (let d = -3; d <= 3; d++) {
        const w = Math.exp(-(d * d) / 5);
        sum += ((weeks[i + d] ?? 0) / top) * w;
        weight += w;
      }
      const level = Math.sqrt(sum / weight);
      const lit = (0.2 + 0.8 * level) * (0.55 + 0.45 * Math.cos(i * 0.8 + a));
      const mix = 0.5 + 0.5 * Math.sin(i * 0.33 + a * 2);
      const rgb = base.map((b, c) => Math.round(b + (inks[0][c] * (1 - mix) + inks[1][c] * mix - b) * lit));
      const y = SM + IH * 1.25 - (i + 1) * step;
      return `<rect x="${n1(-SW * 0.4)}" y="${n1(y)}" width="${n1(SW * 1.8)}" height="${n1(step + 0.6)}" fill="rgb(${rgb.join(",")})"/>`;
    })
    .join("");
  const lean = -14 + (seed % 5) * 7;
  return `<g clip-path="url(#stampIn)"><g filter="url(#stampSoft)" transform="rotate(${lean} ${SW / 2} ${SH / 2})">${bands}</g></g>`;
}

/** One postage stamp, as on the back of the card: the picture over the repository's year. */
function stamp(s: BackStamp, i: number, x: number, y: number, scale: number): string {
  const pad = IW * 0.07;
  const value = String(s.commits);
  const name = (s.name.length > 12 ? s.name.slice(0, 11) + "." : s.name).toUpperCase();
  const shade = `stroke="${DARK}" stroke-opacity="0.6" stroke-width="3" stroke-linejoin="round" paint-order="stroke"`;
  let art = "";
  let defs = "";
  if (s.art?.kind === "icon") {
    const size = IW * 0.66;
    const ix = n1(SM + (IW - size) / 2);
    const iy = n1(SM + IH * 0.24);
    const box = `x="${ix}" y="${iy}" width="${n1(size)}" height="${n1(size)}"`;
    defs = `<mask id="icon${i}" maskUnits="userSpaceOnUse" ${box}><svg ${box} viewBox="${esc(s.art.viewBox)}" fill="#fff">${s.art.inner}</svg></mask>`;
    // a solid shape that breaks into halftone dots towards its foot, like the prints
    art = `<g mask="url(#icon${i})"><rect ${box} fill="url(#stampInk)"/><rect ${box} fill="url(#stampDots)"/></g>`;
  } else if (s.art?.kind === "print") {
    art = `<image href="${s.art.href}" x="${n1(SM + IW * 0.09)}" y="${n1(SM + IH * 0.25)}" width="${n1(IW * 0.82)}" height="${n1(IH * 0.56)}" preserveAspectRatio="xMidYMax meet"/>`;
  }
  const valueSize = Math.min(IW * 0.26, (IW * 0.62) / (value.length * 0.56));
  const nameSize = Math.min(11.5, (IW - pad * 2) / (name.length * 0.74));
  return [
    `<g transform="translate(${n1(x)} ${n1(y)}) scale(${scale.toFixed(4)})">`,
    defs,
    `<g mask="url(#stampHoles)"><rect width="${SW}" height="${SH}" fill="${PALE}"/><rect x="${n1(SM)}" y="${n1(SM)}" width="${n1(IW)}" height="${n1(IH)}" fill="${DARK}"/></g>`,
    field(s.weeks, s.inks, s.seed),
    `<ellipse cx="${n1(SM + IW * 0.5)}" cy="${n1(SM + IH * 0.54)}" rx="${n1(IW * 0.62)}" ry="${n1(IH * 0.46)}" fill="url(#stampPool)" clip-path="url(#stampIn)"/>`,
    art,
    `<text x="${n1(SM + pad)}" y="${n1(SM + pad * 0.8 + valueSize * 0.76)}" font-size="${n1(valueSize)}" letter-spacing="-0.6" fill="${PALE}" ${shade}>${esc(value)}</text>`,
    `<text x="${SW / 2}" y="${n1(SM + IH - pad)}" text-anchor="middle" font-size="${n1(nameSize)}" letter-spacing="0.5" fill="${PALE}" ${shade}>${esc(name)}</text>`,
    `</g>`,
  ].join("");
}

/**
 * The back of the card, small: the top four repositories as their stamps, each picture over that
 * repository's own weeks, and the year as squares underneath.
 */
export function drawBack(back: Back, ink: string): string {
  const shown = back.days.filter((d) => d.contributionCount > 0).length;
  const height = 79;
  const scale = height / SH;
  // Spread across the card, so the last stamp ends where the squares do.
  const gap = back.stamps.length > 1 ? Math.min(40, (ROOM - back.stamps.length * SW * scale) / (back.stamps.length - 1)) : 0;
  const r = SW * 0.038;
  const holes: string[] = [];
  const along = (len: number) => Math.max(5, Math.round(len / (r * 2.9)));
  const nx = along(SW);
  const ny = along(SH);
  for (let i = 0; i < nx; i++) for (const y of [0, SH]) holes.push(`<circle cx="${n1(((i + 0.5) * SW) / nx)}" cy="${y}" r="${n1(r)}"/>`);
  for (let i = 0; i < ny; i++) for (const x of [0, SW]) holes.push(`<circle cx="${x}" cy="${n1(((i + 0.5) * SH) / ny)}" r="${n1(r)}"/>`);
  const inner = `x="${n1(SM)}" y="${n1(SM)}" width="${n1(IW)}" height="${n1(IH)}"`;
  const defs = [
    `<mask id="stampHoles" maskUnits="userSpaceOnUse" x="0" y="0" width="${SW}" height="${SH}"><rect width="${SW}" height="${SH}" fill="#fff"/><g fill="#000">${holes.join("")}</g></mask>`,
    `<clipPath id="stampIn"><rect ${inner}/></clipPath>`,
    `<filter id="stampSoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.4"/></filter>`,
    `<radialGradient id="stampPool"><stop offset="0" stop-color="${DARK}" stop-opacity="0.86"/><stop offset="0.55" stop-color="${DARK}" stop-opacity="0.62"/><stop offset="1" stop-color="${DARK}" stop-opacity="0"/></radialGradient>`,
    `<linearGradient id="stampInk" x1="0" y1="0" x2="0" y2="1"><stop offset="0.38" stop-color="${PALE}"/><stop offset="0.78" stop-color="${PALE}" stop-opacity="0"/></linearGradient>`,
    `<pattern id="stampDots" patternUnits="userSpaceOnUse" width="3" height="3"><circle cx="1.5" cy="1.5" r="1" fill="${PALE}"/></pattern>`,
  ].join("");
  const stamps = back.stamps.map((s, i) => stamp(s, i, LEFT + i * (SW * scale + gap), 11, scale)).join("");
  const label = `${back.handle} in ${YEAR}: ${back.stamps.map((s) => `${s.name}, ${s.commits} commits`).join("; ")}. Showed up on ${shown} of ${back.days.length} days.`;
  const over = [
    stamps,
    `<text x="${LEFT}" y="106" font-size="8.5" letter-spacing="1.3" fill="${ink}" opacity="0.72">${esc(fitCaps(`${back.handle} showed up`))}</text>`,
    `<text x="${LEFT}" y="123" font-size="15" fill="${ink}">${shown} of ${back.days.length} days</text>`,
    strip(back.days, ink, W - 22, 96),
  ].join("");
  return card(label, defs, "", over);
}

/** A small-caps label, shortened if it would run into the squares. */
const fitCaps = (text: string) => (text.length > 22 ? text.slice(text.indexOf(" ") + 1) : text).toUpperCase();
