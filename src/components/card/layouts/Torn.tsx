import type { CSSProperties } from "react";
import { activeDays, facts, fmt, rankLabel, bestDay } from "@/lib/stats";
import { persona } from "@/lib/persona";
import { Arch, Asterisk, Burst, Grain, Shape, Tape, Torn as TornSheet, Wordmark } from "../parts";
import { CARD_H, CARD_W, LayoutProps } from "../types";
import s from "./Torn.module.css";

const SIDE = 72;
const INNER = CARD_W - SIDE * 2;
/**
 * The torn sheet is wider than the card and turned a few degrees, so the tear climbs to the right.
 * (The shared part clips a tear that slopes by more than its own margin, so the tilt is done here.)
 */
const SHEET_LEFT = -80;
const SHEET_TOP = 846;
const SHEET_TILT = 3.2;
/** Height of the tear at a given x on the card. */
const tearY = (x: number) => SHEET_TOP - Math.tan((SHEET_TILT * Math.PI) / 180) * (x - SHEET_LEFT);

/** Rough width of a string in ems, for Fraunces numerals and for the lighter unit words. */
const numEm = (t: string) =>
  t.split("").reduce((w, c) => w + (c === "," || c === "." ? 0.21 : c === "1" ? 0.39 : 0.52), 0);
const wordEm = (t: string) => t.length * 0.4;

/** The biggest numeral size that keeps "number unit" on one line. */
function fitLine(num: string, unit: string, max: number, unitRatio: number) {
  const size = Math.min(max, Math.floor(INNER / (numEm(num) + wordEm(unit) * unitRatio + 0.1)));
  return { size, unit: Math.round(size * unitRatio) };
}

function Line({ num, unit, max, ratio }: { num: string; unit: string; max: number; ratio: number }) {
  const f = fitLine(num, unit, max, ratio);
  return (
    <div className={s.line} style={{ fontSize: f.size }}>
      <span className={`uw-serif ${s.num}`}>{num}</span>
      <span className={`uw-serif ${s.unit}`} style={{ fontSize: f.unit }}>
        {unit}
      </span>
    </div>
  );
}

export default function Torn({ stats, username, avatarUrl }: LayoutProps) {
  const total = stats.calendarData.length;
  const notes = facts(stats).slice(0, 3);
  // With no stars yet, the sticker shows the biggest day instead.
  const hasStars = stats.starsEarned > 0;
  const stars = fmt(hasStars ? stats.starsEarned : bestDay(stats).count);
  const title = persona(stats).title;
  const tag = `@${username} / ${stats.year} on github`;
  // long names get smaller lettering so the tape never reaches the avatar
  const tagSize = Math.min(30, Math.floor(760 / (tag.length * 0.66)));

  return (
    <div className={s.root}>
      <header className={s.head}>
        <Tape rotate={-2.5} style={{ fontSize: tagSize } as CSSProperties}>
          {tag}
        </Tape>
        <Arch username={username} url={avatarUrl} size={88} />
      </header>

      <div className={s.lines}>
        <Line num={fmt(stats.totalCommits)} unit="contributions" max={262} ratio={0.28} />
        <Line num={String(stats.longestStreak)} unit="days in a row" max={142} ratio={0.43} />
        <Line num={String(activeDays(stats))} unit={`days out of ${total}`} max={142} ratio={0.43} />
      </div>

      <Shape kind="ticket" width={404} height={150} fill="#ffffff" rotate={2.5} style={{ right: 66, top: 452 }}>
        <span className={`uw-type ${s.slipCap}`}>unofficial title</span>
        <span className={`uw-serif ${s.slipTitle}`} style={{ fontSize: title.length > 30 ? 28 : 33 }}>
          {title}
        </span>
      </Shape>

      <TornSheet
        width={CARD_W - SHEET_LEFT * 2}
        height={CARD_H - SHEET_TOP + 120}
        color="var(--accent)"
        seed={23}
        style={{
          left: SHEET_LEFT,
          top: SHEET_TOP,
          transform: `rotate(${-SHEET_TILT}deg)`,
          transformOrigin: "0 0",
        }}
      />

      <ul className={s.facts}>
        {notes.map((n) => (
          <li key={n}>
            <Asterisk size={32} color="var(--on-accent)" />
            <span>{n}</span>
          </li>
        ))}
      </ul>

      <footer className={s.foot}>
        <Wordmark size={66} />
        <div className={s.sign}>
          <span className="uw-type">{rankLabel(stats.commitRank)}</span>
          <b>{stats.year}</b>
        </div>
      </footer>

      <Burst
        size={226}
        fill="var(--sticker)"
        points={16}
        style={{ right: 60, top: tearY(CARD_W - 60 - 113) - 128, transform: "rotate(9deg)" }}
      >
        <span className={`uw-serif ${s.stars}`} style={{ fontSize: Math.min(70, Math.floor(138 / numEm(stars))) }}>
          {stars}
        </span>
        <span className={`uw-type ${s.starsCap}`}>{hasStars ? "stars" : "best day"}</span>
      </Burst>

      <Grain />
    </div>
  );
}
