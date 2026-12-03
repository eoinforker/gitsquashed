import type { ReactNode } from "react";
import type { LayoutProps } from "../types";
import { Arch, Asterisk, Burst, Grain, Shape, Tape, Torn, Wordmark } from "../parts";
import { bestDay, fmt, rankLabel, activeDays } from "@/lib/stats";
import { persona } from "@/lib/persona";
import s from "./Tiles.module.css";

/** Font size that keeps a one-line value inside the given width. */
const fitLine = (text: string, width: number, max: number, ratio = 0.47) =>
  Math.min(max, Math.floor(width / (Math.max(1, text.length) * ratio)));

/** Font size that lets wrapped text fill a box without spilling out of it. */
const fitBox = (text: string, width: number, height: number, max: number, ratio = 0.62) =>
  Math.min(max, Math.floor(Math.sqrt((width * height) / (Math.max(1, text.length) * ratio))));

/** A postage stamp: a square of paper with perforations punched along every edge. */
function Stamp({
  size,
  fill,
  rotate,
  left,
  top,
  children,
}: {
  size: number;
  fill: string;
  rotate: number;
  left: number;
  top: number;
  children: ReactNode;
}) {
  const n = 9;
  const step = size / n;
  const r = step * 0.3;
  const holes: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    holes.push([i * step, 0], [i * step, size], [0, i * step], [size, i * step]);
  }
  return (
    <div className="uw-shape" style={{ width: size, height: size, left, top, transform: `rotate(${rotate}deg)` }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <mask id="uw-stamp-holes">
          <rect width={size} height={size} fill="#fff" />
          {holes.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#000" />
          ))}
        </mask>
        <rect width={size} height={size} fill={fill} mask="url(#uw-stamp-holes)" />
        <rect
          x={step * 0.62}
          y={step * 0.62}
          width={size - step * 1.24}
          height={size - step * 1.24}
          fill="none"
          stroke="var(--ink)"
          strokeOpacity="0.28"
          strokeWidth="2.5"
        />
      </svg>
      <div className="uw-shape-body">{children}</div>
    </div>
  );
}

/** "a, b & c" */
function listed(items: string[]): string {
  const l = items.map((x) => x.toLowerCase());
  if (l.length === 0) return "nothing yet";
  if (l.length === 1) return l[0];
  return `${l.slice(0, -1).join(", ")} & ${l[l.length - 1]}`;
}

export default function Tiles({ stats, username, avatarUrl, theme }: LayoutProps) {
  const title = persona(stats).title;
  const total = fmt(stats.totalCommits);
  const streak = String(stats.longestStreak);
  // With no stars yet, this tile shows active days instead.
  const hasStars = stats.starsEarned > 0;
  const stars = fmt(hasStars ? stats.starsEarned : activeDays(stats));
  const best = bestDay(stats);
  const langs = listed(stats.topLanguages);

  // "top 5–10%" reads better as a small word over a big figure
  const rank = rankLabel(stats.commitRank);
  const cut = rank.indexOf(" ");
  const rankWord = cut > 0 ? rank.slice(0, cut) : "";
  const rankFigure = cut > 0 ? rank.slice(cut + 1) : rank;

  return (
    <div className={s.root}>
      <header className={s.head}>
        <Tape rotate={-2.5}>
          @{username} <span className={s.dim}>/</span> {stats.year} on github
        </Tape>
        <Arch username={username} url={avatarUrl} size={86} />
      </header>

      {/* hero: the job title nobody gave you */}
      <Shape kind="wavy" width={748} height={372} fill="var(--t-pink)" rotate={-2.2} style={{ left: 50, top: 196 }}>
        <div className={s.heroBody}>
          <div className={`uw-serif ${s.title}`} style={{ fontSize: fitBox(title, 610, 228, 92) }}>
            {title}
          </div>
          <div className={`uw-type ${s.cap}`}>your unofficial title</div>
        </div>
      </Shape>

      <Stamp size={276} fill="var(--t-sun)" rotate={5} left={760} top={266}>
        {rankWord && <div className={`uw-type ${s.over}`}>{rankWord}</div>}
        <div className={`uw-serif ${s.value}`} style={{ fontSize: fitLine(rankFigure, 196, 92, 0.5) }}>
          {rankFigure}
        </div>
        <div className={`uw-type ${s.cap}`}>of github</div>
      </Stamp>

      <Shape kind="octagon" width={436} height={338} fill="var(--t-violet)" rotate={1.6} style={{ left: 46, top: 570 }}>
        <div className={`uw-serif ${s.value} ${s.onViolet}`} style={{ fontSize: fitLine(total, 356, 170) }}>
          {total}
        </div>
        <div className={`uw-type ${s.cap} ${s.onViolet}`}>contributions</div>
      </Shape>

      <Shape kind="scallop" width={304} height={304} fill="var(--t-lime)" rotate={-4} style={{ left: 478, top: 556 }}>
        <div className={`uw-serif ${s.value}`} style={{ fontSize: fitLine(streak, 190, 150) }}>
          {streak}
        </div>
        <div className={`uw-type ${s.cap}`}>day streak</div>
      </Shape>

      <Shape kind="soft" width={262} height={318} fill="var(--t-sky)" rotate={3} style={{ left: 776, top: 592 }}>
        <div className={`uw-type ${s.over}`}>biggest day</div>
        <div className={`uw-serif ${s.value}`} style={{ fontSize: fitLine(String(best.count), 190, 150) }}>
          {best.count}
        </div>
        <div className={`uw-type ${s.cap}`}>on {best.label}</div>
      </Shape>

      <Shape kind="wavy" width={318} height={236} fill="var(--t-sun)" rotate={-3} style={{ left: 52, top: 938 }}>
        <div className={`uw-serif ${s.value}`} style={{ fontSize: fitLine(stars, 256, 112) }}>
          {stars}
        </div>
        <div className={`uw-type ${s.cap}`}>{hasStars ? "stars" : "active days"}</div>
      </Shape>

      <Shape kind="ticket" width={652} height={250} fill="var(--t-pink)" rotate={1.8} style={{ left: 384, top: 928 }}>
        <div className={s.ticketBody}>
          <div className={`uw-serif ${s.langs}`} style={{ fontSize: fitBox(langs, 500, 132, 68) }}>
            {langs}
          </div>
          <div className={`uw-type ${s.cap}`}>spoken fluently</div>
        </div>
      </Shape>

      {/* ornaments */}
      <Burst size={150} fill="var(--ink)" points={16} style={{ left: 8, top: 148, transform: "rotate(-12deg)" }}>
        <span className={`uw-serif ${s.burstYear}`}>{stats.year}</span>
      </Burst>
      <Burst size={92} fill="var(--ink)" points={10} style={{ left: 428, top: 852, transform: "rotate(14deg)" }}>
        <Asterisk size={40} color="var(--t-lime)" />
      </Burst>

      <Torn width={1080} height={150} color="var(--accent)" seed={23} slope={-14} style={{ left: 0, top: 1200 }}>
        <div className={theme === "pink" ? `${s.foot} ${s.footPink}` : s.foot}>
          <Wordmark size={56} />
          <span className={`uw-type ${s.footNote}`}>my {stats.year}, cut out and kept</span>
        </div>
      </Torn>

      <Grain />
    </div>
  );
}
