import type { NextApiRequest, NextApiResponse } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { BRAND, YEAR } from "@/lib/brand";
import { persona } from "@/lib/persona";
import { Back, Face, RIBBONS, StampArt, draw, drawBack } from "@/lib/badgeDraw";
import { RIBBONS as TONES, plan } from "@/lib/stampPlan";
import { paintStill } from "@/lib/stampPaint";
import type { Stats } from "@/lib/stats";
import type { Theme } from "@/components/card/types";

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

type Assets = { fetch: (url: string) => Promise<Response> };

/**
 * The picture for a stamp, read from the site's own files and carried inside the badge, because
 * an image in a README cannot fetch anything else. A picture that cannot be read is left off.
 */
async function art(picture: { kind: string; name: string }, assets: Assets | undefined, origin: string): Promise<StampArt> {
  try {
    const path = picture.kind === "icon" ? `/stamps/icons/${picture.name}.svg` : `/stamps/${picture.name}-light.webp`;
    let response = assets ? await assets.fetch(`https://assets.local${path}`).catch(() => null) : null;
    if (!response?.ok) response = await fetch(origin + path);
    if (!response.ok) return null;
    if (picture.kind === "icon") {
      const svg = /<svg[^>]*viewBox="([\d. -]+)"[^>]*>([\s\S]*)<\/svg>/.exec(await response.text());
      return svg ? { kind: "icon", viewBox: svg[1], inner: svg[2] } : null;
    }
    return { kind: "print", href: `data:image/webp;base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}` };
  } catch {
    return null;
  }
}

/** The back of the card: the four busiest repositories, each with the stamp the card gives it. */
async function backOf(stats: Stats, username: string, assets: Assets | undefined, origin: string): Promise<Back | null> {
  const row = (stats.repos ?? []).slice(0, 4);
  if (!row.length) return null;
  // The same pick as the card's back, minus the moving-type creatures a still image cannot show.
  const picks = plan(row, true);
  const arts = await Promise.all(picks.map((pick) => art(pick.picture, assets, origin)));
  return {
    handle: `@${username}`,
    days: stats.calendarData,
    stamps: row.map((repo, i) => ({
      name: repo.name,
      commits: repo.commits,
      field: paintStill(
        repo.weeks?.length ? repo.weeks : Array.from({ length: 53 }, (_, k) => 1 + Math.sin(k * 0.4 + picks[i].seed) + Math.sin(k * 0.13 + picks[i].seed * 2)),
        TONES[picks[i].tone],
        picks[i].seed
      ),
      art: arts[i],
    })),
  };
}


/**
 * A small card for a profile README: the year's total and the longest streak, or the job title
 * as the headline with ?title=1. ?side=back turns it over: four repository stamps and the year
 * as squares.
 * It only reads the saved copy of a year, so it never asks GitHub for anything. A profile
 * that has not been looked up yet gets a plain badge that links to the site.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const username = (typeof req.query.username === "string" ? req.query.username : "").toLowerCase();
  if (!/^[a-z0-9-]{1,39}$/.test(username)) {
    return res.status(400).send("Bad username");
  }
  const asked = typeof req.query.theme === "string" ? req.query.theme : "";
  const name = (asked in THEMES ? asked : "violet") as Theme;
  const theme = THEMES[name];

  let stats: Stats | null = null;
  let assets: Assets | undefined;
  try {
    const { env } = getCloudflareContext();
    assets = (env as { ASSETS?: Assets }).ASSETS;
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

  let back: Back | null = null;
  if (req.query.side === "back" && stats && stats.totalCommits > 0) {
    try {
      const secure = req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
      back = await backOf(stats, username, assets, `${secure}://${req.headers.host}`);
    } catch {
      // keep the front
    }
  }

  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=10800");
  res.setHeader("X-Content-Type-Options", "nosniff");
  return res.status(200).send(back ? drawBack(back, name, theme) : draw(face, name, theme, RIBBONS[name]));
}
