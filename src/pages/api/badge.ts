import type { NextApiRequest, NextApiResponse } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { BRAND, YEAR } from "@/lib/brand";
import { persona } from "@/lib/persona";
import type { Stats } from "@/lib/stats";

type Store = {
  prepare: (sql: string) => { bind: (...values: unknown[]) => { first: <T>() => Promise<T | null> } };
};

const THEMES: Record<string, { accent: string; on: string }> = {
  violet: { accent: "#7a5cfa", on: "#ffffff" },
  pink: { accent: "#ff8fbe", on: "#15143a" },
  sun: { accent: "#ffb627", on: "#15143a" },
  sky: { accent: "#5b9bf0", on: "#15143a" },
  lime: { accent: "#cfe544", on: "#15143a" },
};

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** A rough width for a line of text, so the badge can be sized without measuring fonts. */
const width = (s: string, size: number, bold = false) => Math.ceil(s.length * size * (bold ? 0.6 : 0.55));

function draw(top: string, bottom: string, theme: { accent: string; on: string }): string {
  const h = 56;
  const tile = 56;
  const pad = 14;
  const w = tile + pad + Math.max(width(top, 14, true), width(bottom, 12)) + pad;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`${top}. ${bottom}`)}">`,
    `<title>${esc(`${top}. ${bottom}`)}</title>`,
    `<clipPath id="r"><rect width="${w}" height="${h}" rx="10"/></clipPath>`,
    `<g clip-path="url(#r)">`,
    `<rect width="${w}" height="${h}" fill="#151419"/>`,
    `<rect width="${tile}" height="${h}" fill="${theme.accent}"/>`,
    `<text x="${tile / 2}" y="37" text-anchor="middle" font-family="${FONT}" font-size="26" font-weight="700" fill="${theme.on}">g<tspan opacity="0.7">.</tspan></text>`,
    `<text x="${tile + pad}" y="24" font-family="${FONT}" font-size="14" font-weight="700" fill="#f3efe6">${esc(top)}</text>`,
    `<text x="${tile + pad}" y="42" font-family="${FONT}" font-size="12" fill="#f3efe6" opacity="0.72">${esc(bottom)}</text>`,
    `</g>`,
    `</svg>`,
  ].join("");
}

/**
 * A small picture for a profile README: the year's total and job title for one username.
 * It only reads the saved copy of a year, so it never asks GitHub for anything. A profile
 * that has not been looked up yet gets a plain badge that links to the site.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const username = (typeof req.query.username === "string" ? req.query.username : "").toLowerCase();
  if (!/^[a-z0-9-]{1,39}$/.test(username)) {
    return res.status(400).send("Bad username");
  }
  const theme = THEMES[typeof req.query.theme === "string" ? req.query.theme : ""] || THEMES.violet;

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

  let top = `${username}'s ${YEAR}`;
  let bottom = `See the year on ${BRAND}`;
  if (stats && stats.totalCommits > 0) {
    try {
      top = persona(stats).title;
      bottom = `${stats.totalCommits.toLocaleString("en-GB")} contributions in ${YEAR} · ${BRAND}`;
    } catch {
      // keep the plain badge
    }
  }

  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=10800");
  res.setHeader("X-Content-Type-Options", "nosniff");
  return res.status(200).send(draw(top, bottom, theme));
}
