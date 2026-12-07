import { BRAND, YEAR } from "@/lib/brand";
import { BADGE_FONT } from "@/lib/badgeFont";
import { foilStops } from "@/lib/inks";
import type { Theme } from "@/components/card/types";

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
function strip(days: NonNullable<Face["days"]>, ink: string, right: number, top: number, step = 3.9): string {
  if (!days.length) return "";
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
      return `<rect x="${(x0 + Math.floor(at / 7) * step).toFixed(1)}" y="${(top + (at % 7) * step).toFixed(1)}" width="${(step - 0.8).toFixed(1)}" height="${(step - 0.8).toFixed(1)}" rx="0.8" fill="${ink}" opacity="${opacity.toFixed(2)}"/>`;
    })
    .join("");
}

/** The inks each colourway paints its ribbons in. */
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
/** The card's dark, warmed a little towards an ink, so the corners glow in the colourway. */
function tint(ink: string, by: number): string {
  const dark = [21, 20, 26];
  const to = [1, 3, 5].map((at) => parseInt(ink.slice(at, at + 2), 16));
  return `rgb(${dark.map((c, i) => Math.round(c + (to[i] - c) * by)).join(",")})`;
}

function card(theme: Theme, ink: string, label: string, defs: string, under: string, over: string): string {
  // the spine is the colourway's own foil, as on the card
  const stops = foilStops(theme);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">`,
    `<title>${esc(label)}</title>`,
    `<defs>`,
    `<style>@font-face{font-family:"gs";src:url(data:font/woff2;base64,${BADGE_FONT}) format("woff2");}text{font-family:"gs",-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;font-weight:700;}</style>`,
    `<clipPath id="card"><rect width="${W}" height="${H}" rx="16"/></clipPath>`,
    `<linearGradient id="foil" x1="0" y1="0" x2="0" y2="1">${stops.map((stop, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${stop}"/>`).join("")}</linearGradient>`,
    `<linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tint(ink, 0.1)}"/><stop offset="0.45" stop-color="#15141a"/><stop offset="1" stop-color="${tint(ink, 0.15)}"/></linearGradient>`,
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
export function draw(face: Face, theme: Theme, ink: string, inks: string[]): string {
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
  return card(theme, ink, label, defs, face.ribbons ? ribbons(face.ribbons, W, H, inks, !!face.bold) : "", over);
}

/** What a stamp carries: a keyword icon's own drawing, or a halftone print as a data URL. */
export type StampArt = { kind: "icon"; viewBox: string; inner: string } | { kind: "print"; href: string } | null;

export interface BackStamp {
  name: string;
  commits: number;
  /** That repository's year, painted as ribbons: an image as a data URL. */
  field: string;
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

/** One postage stamp, as on the back of the card: the picture over the repository's year. */
function stamp(s: BackStamp, i: number, x: number, y: number, scale: number): string {
  const pad = IW * 0.07;
  const value = String(s.commits);
  const name = (s.name.length > 12 ? s.name.slice(0, 11) + "." : s.name).toUpperCase();
  const shade = `stroke="${DARK}" stroke-opacity="0.6" stroke-width="3" stroke-linejoin="round" paint-order="stroke"`;
  const inner = `x="${n1(SM)}" y="${n1(SM)}" width="${n1(IW)}" height="${n1(IH)}"`;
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
    `<image href="${s.field}" ${inner} preserveAspectRatio="none"/>`,
    `<rect ${inner} filter="url(#stampGrain)" opacity="0.22" style="mix-blend-mode:overlay"/>`,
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
export function drawBack(back: Back, theme: Theme, ink: string): string {
  const shown = back.days.filter((d) => d.contributionCount > 0).length;
  const height = 89;
  const scale = height / SH;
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
    // the grain the card's stamps are printed with: it shows in the bright ribbons and leaves the dark alone
    `<filter id="stampGrain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7"/><feColorMatrix values="2.4 0 0 0 -0.7  2.4 0 0 0 -0.7  2.4 0 0 0 -0.7  0 0 0 0 1"/><feComposite in2="SourceGraphic" operator="in"/></filter>`,
    `<radialGradient id="stampPool"><stop offset="0" stop-color="${DARK}" stop-opacity="0.86"/><stop offset="0.55" stop-color="${DARK}" stop-opacity="0.62"/><stop offset="1" stop-color="${DARK}" stop-opacity="0"/></radialGradient>`,
    `<linearGradient id="stampInk" x1="0" y1="0" x2="0" y2="1"><stop offset="0.38" stop-color="${PALE}"/><stop offset="0.78" stop-color="${PALE}" stop-opacity="0"/></linearGradient>`,
    `<pattern id="stampDots" patternUnits="userSpaceOnUse" width="3" height="3"><circle cx="1.5" cy="1.5" r="1" fill="${PALE}"/></pattern>`,
  ].join("");
  const stamps = back.stamps.map((s, i) => stamp(s, i, LEFT + i * (SW * scale + gap), 8, scale)).join("");
  // one line beside the squares; a long name gives way to the count
  const count = `${shown} of ${back.days.length} days`;
  const said = (back.handle.length > 12 ? `showed up ${count}` : `${back.handle} ${count}`).toUpperCase();
  const label = `${back.handle} in ${YEAR}: ${back.stamps.map((s) => `${s.name}, ${s.commits} commits`).join("; ")}. Showed up on ${shown} of ${back.days.length} days.`;
  const over = [
    stamps,
    `<text x="${LEFT}" y="118" font-size="8.5" letter-spacing="1.3" fill="${ink}" opacity="0.8">${esc(said)}</text>`,
    strip(back.days, ink, W - 22, 102.5, 3.5),
  ].join("");
  return card(theme, ink, label, defs, "", over);
}
