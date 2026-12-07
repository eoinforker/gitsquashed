import type { NextApiRequest, NextApiResponse } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { BRAND, YEAR } from "@/lib/brand";
import { persona } from "@/lib/persona";
import { BADGE_FONT } from "@/lib/badgeFont";
import type { Stats } from "@/lib/stats";

type Store = {
  prepare: (sql: string) => { bind: (...values: unknown[]) => { first: <T>() => Promise<T | null> } };
};

/** The pale ink each colourway prints in, as on the cards. */
const THEMES: Record<string, string> = {
  violet: "#b9a6ff",
  pink: "#ffb3d1",
  sun: "#ffd27a",
  sky: "#a8ccff",
  lime: "#dff59a",
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Font size that keeps `text` on one line inside `room`, as the cards do. */
const fit = (text: string, room: number, max: number) => Math.min(max, room / Math.max(1, text.length * 0.56));

interface Face {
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
const RIBBONS: Record<string, string[]> = {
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

/** A small contributor card: the foil spine on the left, the title, and two numbers. */
function draw(face: Face, ink: string, inks: string[]): string {
  const w = 440;
  const h = 132;
  const spine = 36;
  const left = spine + 22;
  const room = w - left - 22;
  const size = fit(face.title, room, 34);
  const facts = face.facts
    .map(([label, value], i) => {
      const x = left + i * 150;
      return (
        `<text x="${x}" y="98" font-size="8.5" letter-spacing="1.3" fill="${ink}" opacity="0.72">${esc(label.toUpperCase())}</text>` +
        `<text x="${x}" y="118" font-size="18" fill="${ink}">${esc(value)}</text>`
      );
    })
    .join("");
  const label = `${face.title}. ${face.facts.map(([l, v]) => `${v} ${l}`).join(", ")}`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">`,
    `<title>${esc(label)}</title>`,
    `<defs>`,
    `<style>@font-face{font-family:"gs";src:url(data:font/woff2;base64,${BADGE_FONT}) format("woff2");}text{font-family:"gs",-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;font-weight:700;}</style>`,
    `<clipPath id="card"><rect width="${w}" height="${h}" rx="16"/></clipPath>`,
    `<linearGradient id="foil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8a4ff"/><stop offset="0.28" stop-color="#8fe3ff"/><stop offset="0.55" stop-color="#ff9ec4"/><stop offset="0.8" stop-color="#d9f08f"/><stop offset="1" stop-color="#b8a4ff"/></linearGradient>`,
    `<filter id="soft" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="7 16"/></filter>`,
    `<linearGradient id="fadeTo" x1="0" y1="0" x2="1" y2="0"><stop offset="0.62" stop-color="#000"/><stop offset="0.86" stop-color="#999"/><stop offset="1" stop-color="#fff"/></linearGradient>`,
    `<mask id="fade"><rect width="${w}" height="${h}" fill="url(#fadeTo)"/></mask>`,
    `<filter id="softBold" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="4 14"/></filter>`,
    `<linearGradient id="fadeToBold" x1="0" y1="0" x2="1" y2="0"><stop offset="0.5" stop-color="#000"/><stop offset="0.78" stop-color="#aaa"/><stop offset="1" stop-color="#fff"/></linearGradient>`,
    `<mask id="fadeBold"><rect width="${w}" height="${h}" fill="url(#fadeToBold)"/></mask>`,
    `<linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b2a30"/><stop offset="0.45" stop-color="#15141a"/><stop offset="1" stop-color="#2a2718"/></linearGradient>`,
    `</defs>`,
    `<g clip-path="url(#card)">`,
    `<rect width="${w}" height="${h}" fill="url(#sheen)"/>`,
    face.ribbons ? ribbons(face.ribbons, w, h, inks, !!face.bold) : "",
    `<rect width="${spine}" height="${h}" fill="url(#foil)"/>`,
    `<line x1="${spine}" y1="3" x2="${spine}" y2="${h}" stroke="#15141a" stroke-width="5" stroke-dasharray="0.1 9" stroke-linecap="round"/>`,
    `<text transform="translate(${spine / 2 + 4} 12) rotate(90)" font-size="12" fill="#15141a">${BRAND} <tspan opacity="0.6">${YEAR}</tspan></text>`,
    `<text x="${left}" y="27" font-size="8.5" letter-spacing="1.3" fill="${ink}" opacity="0.72">${esc(face.handle.toUpperCase())}</text>`,
    `<text x="${left}" y="${(46 + size * 0.36).toFixed(1)}" font-size="${size.toFixed(1)}" letter-spacing="-0.6" fill="${ink}">${esc(face.title)}</text>`,
    `<rect x="${left}" y="76" width="${room}" height="1" fill="${ink}" opacity="0.4"/>`,
    face.line ? `<text x="${left}" y="108" font-size="15" fill="${ink}" opacity="0.85">${esc(face.line)}</text>` : facts,
    face.days ? strip(face.days, ink, w - 22, 92) : "",
    `</g>`,
    `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="15.5" fill="none" stroke="#ffffff" stroke-opacity="0.08"/>`,
    `</svg>`,
  ].join("");
}

/**
 * A small card for a profile README: the year's total and the longest streak, or the job title
 * as the headline with ?title=1.
 * It only reads the saved copy of a year, so it never asks GitHub for anything. A profile
 * that has not been looked up yet gets a plain badge that links to the site.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const username = (typeof req.query.username === "string" ? req.query.username : "").toLowerCase();
  if (!/^[a-z0-9-]{1,39}$/.test(username)) {
    return res.status(400).send("Bad username");
  }
  const asked = typeof req.query.theme === "string" ? req.query.theme : "";
  const name = asked in THEMES ? asked : "violet";
  const theme = THEMES[name];

  let stats: Stats | null = null;
  try {
    const { env } = getCloudflareContext();
    const db = (env as { DB?: Store }).DB;
    const row = db
      ? await db.prepare("SELECT body FROM snapshots WHERE username = ? AND year = ?").bind(username, YEAR).first<{ body: string }>()
      : null;
    if (row) stats = JSON.parse(row.body) as Stats;
  } catch {
    stats = null;
  }

  let face: Face = { handle: `@${username}`, title: `${YEAR}, squashed`, facts: [], line: `see the year on ${BRAND}.com` };
  if (stats && stats.totalCommits > 0) {
    try {
      const total = stats.totalCommits.toLocaleString("en-GB");
      const streak = `${stats.longestStreak} days`;
      const rank = /^top/i.test(stats.commitRank || "") ? stats.commitRank.toLowerCase() : "";
      // ?year=1 swaps the second number for the year itself, drawn as squares.
      const days = req.query.year === "1" ? stats.calendarData : undefined;
      // The year is painted behind the card, unless the squares are shown or ?plain=1 asks for the flat one.
      const plain = req.query.plain === "1" || !!days;
      const bold = req.query.ribbons !== "quiet";
      face =
        req.query.title === "1"
          ? {
              handle: `@${username}`,
              title: persona(stats).title,
              facts: days ? [["contributions", total]] : [["contributions", total], ["longest streak", streak]],
              days,
              ribbons: plain ? undefined : stats.calendarData,
              bold,
            }
          : {
              handle: `@${username} in ${YEAR}`,
              title: `${total} contributions`,
              days,
              ribbons: plain ? undefined : stats.calendarData,
              bold,
              facts: rank && !days
                ? [
                    ["longest streak", streak],
                    ["of github, roughly", rank],
                  ]
                : [["longest streak", streak]],
            };
    } catch {
      // keep the plain badge
    }
  }

  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=10800");
  res.setHeader("X-Content-Type-Options", "nosniff");
  return res.status(200).send(draw(face, theme, RIBBONS[name]));
}
