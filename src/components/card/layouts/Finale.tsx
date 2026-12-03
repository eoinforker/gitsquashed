import { useState } from "react";
import { Grain } from "../parts";
import type { LayoutProps } from "../types";
import { Stats, fmt, heatColumns, rankLabel, topMonths } from "@/lib/stats";
import { BRAND_PREFIX, BRAND_WORD } from "@/lib/brand";
import s from "./Finale.module.css";

const cap = (word: string) => word.slice(0, 1).toUpperCase() + word.slice(1);

/**
 * The year drawn as a disc: one spoke per week, one ring per weekday, brighter where
 * more happened. Colour runs around the disc so it catches light like a hologram.
 */
function YearDisc({ stats }: { stats: Stats }) {
  const weeks = heatColumns(stats);
  const n = weeks.length;
  const inner = 150;
  const ring = 46;
  const gap = 3;
  const step = (Math.PI * 2) / n;
  const pad = step * 0.045;
  const cells: JSX.Element[] = [];
  weeks.forEach((week, w) => {
    const a0 = w * step + pad - Math.PI / 2;
    const a1 = (w + 1) * step - pad - Math.PI / 2;
    const hue = (205 + (w / n) * 360) % 360;
    week.forEach((level, d) => {
      if (level < 0) return;
      const r0 = inner + d * ring;
      const r1 = r0 + ring - gap;
      const p = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
      const path = `M${p(r0, a0)} L${p(r1, a0)} A${r1},${r1} 0 0 1 ${p(r1, a1)} L${p(r0, a1)} A${r0},${r0} 0 0 0 ${p(r0, a0)} Z`;
      const fill =
        level === 0
          ? "rgba(255,255,255,0.055)"
          : `hsla(${hue.toFixed(0)}, 96%, ${[0, 58, 62, 66, 74][level]}%, ${[0, 0.34, 0.58, 0.82, 1][level]})`;
      cells.push(<path key={`${w}-${d}`} d={path} fill={fill} />);
    });
  });
  const size = (inner + ring * 7) * 2 + 40;
  const view = `${-size / 2} ${-size / 2} ${size} ${size}`;
  return (
    <div className={s.disc}>
      <svg className={s.bloom} viewBox={view} width={size} height={size}>
        {cells}
      </svg>
      <svg className={s.crisp} viewBox={view} width={size} height={size}>
        {cells}
      </svg>
    </div>
  );
}

/** Three small squares, a nod to the contribution graph. */
function Mark() {
  return (
    <svg className={s.mark} viewBox="0 0 44 44" width="44" height="44">
      <rect x="0" y="0" width="12" height="12" rx="3" opacity="0.35" />
      <rect x="16" y="0" width="12" height="12" rx="3" opacity="0.7" />
      <rect x="32" y="0" width="12" height="12" rx="3" />
      <rect x="0" y="16" width="12" height="12" rx="3" opacity="0.7" />
      <rect x="16" y="16" width="12" height="12" rx="3" />
      <rect x="32" y="16" width="12" height="12" rx="3" opacity="0.35" />
      <rect x="0" y="32" width="12" height="12" rx="3" />
      <rect x="16" y="32" width="12" height="12" rx="3" opacity="0.35" />
      <rect x="32" y="32" width="12" height="12" rx="3" opacity="0.7" />
    </svg>
  );
}

/** A five-by-five mirrored pattern made from the username, for when there is no avatar. */
function Identicon({ username }: { username: string }) {
  let h = 2166136261;
  for (let i = 0; i < username.length; i++) {
    h ^= username.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const on: boolean[][] = [];
  for (let y = 0; y < 5; y++) {
    const row: boolean[] = [];
    for (let x = 0; x < 3; x++) row.push(((h >> (y * 3 + x)) & 1) === 1);
    on.push([row[0], row[1], row[2], row[1], row[0]]);
  }
  if (!on.some((row) => row.some(Boolean))) on[2][2] = true;
  return (
    <svg viewBox="0 0 404 404" width="404" height="404" style={{ display: "block" }}>
      <rect width="404" height="404" fill="#f3efe6" />
      {on.map((row, y) =>
        row.map((cell, x) =>
          cell ? (
            <rect key={`${x}-${y}`} x={52 + x * 60} y={52 + y * 60} width="60" height="60" fill="#121114" />
          ) : null
        )
      )}
    </svg>
  );
}

function Cover({ username, url }: { username: string; url?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={s.cover}>
      {url && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" onError={() => setFailed(true)} />
      ) : (
        <Identicon username={username} />
      )}
    </div>
  );
}

function List({ label, items }: { label: string; items: string[] }) {
  return (
    <div>
      <div className={s.label}>{label}</div>
      <ol className={s.list}>
        {items.map((item, i) => (
          <li key={item}>
            <b>{i + 1}</b>
            <span>{item}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function Finale({ stats, username, avatarUrl }: LayoutProps) {
  const languages = stats.topLanguages.length ? stats.topLanguages : ["Nothing yet"];
  const months = topMonths(stats).map(cap);
  return (
    <div className={s.root}>
      <h2 className={s.title}>My Year in Code</h2>

      <div className={s.art}>
        <YearDisc stats={stats} />
        <div className={s.sheen} />
        <Cover username={username} url={avatarUrl} />
      </div>

      <div className={s.cols}>
        <List label="Top Languages" items={languages} />
        <List label="Busiest Months" items={months.length ? months : ["None yet"]} />
      </div>

      <div className={s.cols}>
        <div>
          <div className={s.label}>Contributions</div>
          <div className={s.big}>{fmt(stats.totalCommits)}</div>
        </div>
        <div>
          <div className={s.label}>Longest Streak</div>
          <div className={s.big}>
            {stats.longestStreak} {stats.longestStreak === 1 ? "day" : "days"}
          </div>
        </div>
      </div>

      <footer className={s.foot}>
        <div className={s.brand}>
          <Mark />
          <span>
            <span className={s.prefix}>{BRAND_PREFIX}</span>
            {BRAND_WORD} {stats.year}
          </span>
        </div>
        <div className={s.handle}>
          <span>{rankLabel(stats.commitRank)}</span>
          github.com/{username}
        </div>
      </footer>

      <Grain dark />
    </div>
  );
}
