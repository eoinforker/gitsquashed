import type { ReactNode } from "react";
import {
  activeDays,
  bestDay,
  fmt,
  longestGap,
  rankLabel,
  showUpRate,
  weekendShare,
} from "@/lib/stats";
import { Arch, Wordmark } from "../parts";
import type { LayoutProps } from "../types";
import s from "./Deadpan.module.css";

/** A cloud made of overlapping circles. */
function Cloud({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 600 520" aria-hidden>
      <circle cx="170" cy="300" r="150" />
      <circle cx="300" cy="170" r="160" />
      <circle cx="450" cy="250" r="140" />
      <circle cx="390" cy="380" r="130" />
      <circle cx="250" cy="390" r="120" />
    </svg>
  );
}

/** A four-petal clover made of overlapping circles. */
function Clover({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 300 300" aria-hidden>
      <circle cx="100" cy="100" r="82" />
      <circle cx="200" cy="100" r="82" />
      <circle cx="100" cy="200" r="82" />
      <circle cx="200" cy="200" r="82" />
    </svg>
  );
}

const Bolt = () => (
  <svg viewBox="0 0 48 48" aria-hidden>
    <path d="M28 4 9 27h12l-3 17 21-25H26z" />
  </svg>
);
const Moon = () => (
  <svg viewBox="0 0 48 48" aria-hidden>
    <path d="M31 5a19 19 0 1 0 12 26A16 16 0 0 1 31 5z" />
  </svg>
);
const Flame = () => (
  <svg viewBox="0 0 48 48" aria-hidden>
    <path d="M25 3c2 9 13 13 13 25a14 14 0 0 1-28 0c0-6 3-10 6-13 0 5 2 7 4 7 0-7 2-13 5-19z" />
  </svg>
);
const Calendar = () => (
  <svg viewBox="0 0 48 48" aria-hidden>
    <path d="M13 4h5v5h12V4h5v5h7v33H6V9h7zm-2 15v18h26V19z" fillRule="evenodd" />
    <rect x="15" y="23" width="7" height="7" rx="1.5" />
  </svg>
);

interface Row {
  tone: "lime" | "sun" | "pink" | "sky";
  icon: ReactNode;
  figure: string;
  line: string;
}

export default function Deadpan({ stats, username, avatarUrl }: LayoutProps) {
  const active = activeDays(stats);
  const total = stats.calendarData.length;
  const off = total - active;
  const rate = showUpRate(stats);
  const best = bestDay(stats);
  const gap = longestGap(stats);
  const weekend = weekendShare(stats);

  // two short sentences, one per line
  const lede: [string, string] =
    active === 0
      ? ["That is 0% of the year so far.", "A clean record, in its way."]
      : off === 0
      ? ["That is every single day so far.", "Someone should check on you."]
      : [
          `That is ${rate}% of the year so far.`,
          `The other ${off} ${off === 1 ? "day was" : "days were"} for thinking.`,
        ];

  const rows: Row[] = [];
  if (best.count > 0) {
    rows.push({
      tone: "sun",
      icon: <Bolt />,
      figure: fmt(best.count),
      line: `contributions on ${best.label}. Nobody has asked what happened.`,
    });
  }
  if (gap >= 2) {
    rows.push({
      tone: "sky",
      icon: <Moon />,
      figure: `${gap} days`,
      line: "The longest break. Welcome back.",
    });
  }
  if (stats.longestStreak >= 2) {
    rows.push({
      tone: "pink",
      icon: <Flame />,
      figure: `${stats.longestStreak} days`,
      line: "in a row. My longest run of the year.",
    });
  }
  rows.push({
    tone: "lime",
    icon: <Calendar />,
    figure: `${weekend}%`,
    line:
      weekend >= 20
        ? "of it happened on a weekend. Rest is on the roadmap."
        : "of it happened on a weekend. Weekends stayed weekends.",
  });

  return (
    <div className={s.root}>
      <Cloud className={s.cloud} />
      <Clover className={s.clover} />

      <header className={s.top}>
        <div className={s.pillWhite}>
          <Wordmark size={36} />
        </div>
        <div className={s.pillDark}>{stats.year}</div>
        <div className={s.arch}>
          <Arch username={username} url={avatarUrl} size={80} />
        </div>
      </header>

      <div className={s.lead}>In {stats.year} I showed up for</div>
      <div className={s.number}>{fmt(active)}</div>
      <div className={s.unit}>{active === 1 ? "day." : "days."}</div>
      <p className={s.lede}>
        {lede[0]}
        <br />
        {lede[1]}
      </p>

      <div className={s.rows}>
        {rows.slice(0, 3).map((r) => (
          <div key={r.line} className={`${s.row} ${s[r.tone]}`}>
            <span className={s.icon}>{r.icon}</span>
            <div className={s.rowText}>
              <b>{r.figure}</b>
              <span>{r.line}</span>
            </div>
          </div>
        ))}
      </div>

      <footer className={s.foot}>
        <span className={s.rank}>{rankLabel(stats.commitRank)}</span>
        <span className={s.total}>
          {fmt(stats.totalCommits)} contributions, <i>@{username}</i>
        </span>
      </footer>
    </div>
  );
}
