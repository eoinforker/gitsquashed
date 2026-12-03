import { persona } from "@/lib/persona";
import { activeDays, bestDay, fmt } from "@/lib/stats";
import { Arch, Grain, Wordmark } from "../parts";
import type { LayoutProps } from "../types";
import s from "./EveryDay.module.css";

/** Squares across in each size, chosen so the whole year fits above the words. */
const ACROSS = { story: 19, post: 27, square: 33 };

/** The whole year as one square per day, with the title underneath. */
export default function EveryDay({ stats, username, avatarUrl, format = "post" }: LayoutProps) {
  const who = persona(stats);
  const best = bestDay(stats);
  const counts = stats.calendarData.map((d) => d.contributionCount);
  const sorted = counts.filter((c) => c > 0).sort((a, b) => a - b);
  const cut = (q: number) => sorted[Math.floor((sorted.length - 1) * q)] ?? 1;
  const top = Math.max(...counts, 1);
  const level = (c: number) => (c === 0 ? 0 : c === top ? 5 : c <= cut(0.25) ? 1 : c <= cut(0.5) ? 2 : c <= cut(0.8) ? 3 : 4);
  return (
    <div className={s.root} data-format={format}>
      <div className={s.days} style={{ gridTemplateColumns: `repeat(${ACROSS[format]}, 1fr)` }}>
        {counts.map((c, i) => (
          <i key={i} className={s["d" + level(c)]} />
        ))}
      </div>
      <div className={s.words}>
        <div className={s.stamp}>
          <Arch username={username} url={avatarUrl} size={format === "story" ? 200 : format === "square" ? 130 : 170} />
        </div>
        <span className={s.kicker}>every square is a day · unofficial title</span>
        <b className={s.title}>{who.title}</b>
        <div className={s.chips}>
          <span>{fmt(stats.totalCommits)} contributions</span>
          <span>{activeDays(stats)} days showed up</span>
          <span>{stats.longestStreak}-day streak</span>
          <span>
            {fmt(best.count)} on {best.label}
          </span>
        </div>
      </div>
      <footer className={s.foot}>
        <Wordmark size={format === "story" ? 60 : 50} />
        <span>
          @{username} · {stats.year}
        </span>
      </footer>
      <Grain dark />
    </div>
  );
}
