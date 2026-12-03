import { CSSProperties, useState } from "react";
import { INKS } from "@/components/card/layouts/Melt";
import type { Theme } from "@/components/card/types";
import { BRAND_PREFIX, BRAND_WORD } from "@/lib/brand";
import { persona } from "@/lib/persona";
import { Stats, activeDays, bestDay, fmt, showUpRate } from "@/lib/stats";
import { RepoStamp } from "@/components/card/Stamp";
import { StandIn } from "@/components/card/parts";
import s from "./ContributorCard.module.css";

export const COLLECT_W = 720;
export const COLLECT_H = 1008;

interface Props {
  stats: Stats;
  username: string;
  theme: Theme;
  avatarUrl?: string;
  live?: boolean;
  side?: "front" | "back";
  /** Let the stamps on the back move. Leave off while the back is out of sight. */
}

/** The card's foil: the colourway's inks, lifted towards white, run top to bottom. */
export function foil(theme: Theme, angle = 180): string {
  const stops = INKS[theme].map((ink) => `rgb(${ink.map((c) => Math.round(c + (255 - c) * 0.35)).join(",")})`);
  return `linear-gradient(${angle}deg, ${[...stops, stops[0]].join(", ")})`;
}

function Photo({ username, url }: { username: string; url?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={s.photo}>
      <div className={s.photoInner}>
        {url && !failed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" onError={() => setFailed(true)} />
        ) : (
          <StandIn username={username} />
        )}
      </div>
    </div>
  );
}

/** The stub down the left edge: foil, the name, and a row of perforations. */
function Stub({ year, label }: { year: number; label: string }) {
  return (
    <div className={s.stub}>
      <div className={s.stubText}>
        <b>
          <span>{BRAND_PREFIX}</span>
          {BRAND_WORD}
        </b>
        <i>{year}</i>
        <em>{label}</em>
      </div>
    </div>
  );
}

/** One square per day of the year, twenty-one across. */
function Days({ stats }: { stats: Stats }) {
  const counts = stats.calendarData.map((d) => d.contributionCount);
  const sorted = counts.filter((c) => c > 0).sort((a, b) => a - b);
  const cut = (q: number) => sorted[Math.floor((sorted.length - 1) * q)] ?? 1;
  const top = Math.max(...counts, 1);
  const level = (c: number) => (c === 0 ? 0 : c === top ? 5 : c <= cut(0.25) ? 1 : c <= cut(0.5) ? 2 : c <= cut(0.8) ? 3 : 4);
  return (
    <div className={s.days}>
      {counts.map((c, i) => (
        <i key={i} className={s["d" + level(c)]} />
      ))}
    </div>
  );
}

/**
 * The contributor card: a collectible with a foil stub. The front is who you were this year,
 * the back is the evidence. Always drawn at 720 x 1008 and scaled by whatever holds it.
 */
export default function ContributorCard({ stats, username, theme, avatarUrl, side = "front", live = false }: Props) {
  const who = persona(stats);
  const best = bestDay(stats);
  const length = who.title.length;
  const titleSize = length <= 14 ? 112 : length <= 24 ? 92 : length <= 34 ? 76 : 62;
  const vars = { ["--foil" as string]: foil(theme), width: COLLECT_W, height: COLLECT_H } as CSSProperties;

  if (side === "back")
    return (
      <div className={`${s.card} ${s.back}`} style={vars}>
        <Stub year={stats.year} label="the evidence" />
        <div className={s.body}>
          <div className={s.kicker}>every square is a day</div>
          <Days stats={stats} />
          <div className={s.rows}>
            {(
              [
                ["showed up", `${activeDays(stats)} days · ${showUpRate(stats)}%`],
                ["biggest day", best.count > 0 ? `${fmt(best.count)} on ${best.label}` : "still to come"],
                ["longest streak", `${stats.longestStreak} days`],
                ["fluent in", stats.topLanguages.slice(0, 3).join(", ") || "nothing yet"],
              ] as [string, string][]
            ).map(([label, value]) => (
              <div key={label} className={s.row}>
                <span>{label}</span>
                <b>{value}</b>
              </div>
            ))}
          </div>
          {stats.repos?.length ? (
            <div className={s.stamps} data-few={stats.repos.length < 4 || undefined}>
              {stats.repos.slice(0, 4).map((repo, _, row) => (
                <RepoStamp key={repo.owner + repo.name} repo={repo} year={stats.year} size={118} row={row} live={live} />
              ))}
              {/* with room to spare, the verdict sits beside the stamps */}
              {stats.repos.length < 4 && <p>{who.verdict}</p>}
            </div>
          ) : (
            <div className={s.verdict}>{who.verdict}</div>
          )}
        </div>
      </div>
    );

  return (
    <div className={s.card} style={vars}>
      <Stub year={stats.year} label="contributor card" />
      <div className={s.body}>
        <Photo username={username} url={avatarUrl} />
        <div className={s.handle}>@{username}</div>
        <div className={s.title} style={{ fontSize: titleSize }}>
          {who.title}
        </div>
        <div className={s.stats}>
          <div>
            <span>contributions</span>
            <b>{fmt(stats.totalCommits)}</b>
          </div>
          <div>
            <span>longest streak</span>
            <b>{stats.longestStreak} days</b>
          </div>
        </div>
      </div>
    </div>
  );
}
