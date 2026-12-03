import { useState } from "react";
import { activeDays, bestDay, fmt, heatColumns, rankLabel } from "@/lib/stats";
import type { Stats } from "@/lib/stats";
import { Wordmark } from "../parts";
import type { LayoutProps } from "../types";
import s from "./Ribbon.module.css";

const ART_W = 1080;
const ART_H = 800;

/** The cover: a 430px square, placed here so the art can be drawn around it. */
const COVER = { x: 325, y: 164, size: 430 };

/** Stripe colours of the ribbon, outside in. */
const STRIPES = ["var(--t-violet)", "var(--t-sky)", "var(--t-lime)", "var(--t-sun)", "var(--t-pink)"];

/**
 * The ribbon is drawn in two parts so the tail passes over the loop where they cross.
 * The parts meet at a point that sits under the cover, so the join never shows.
 */
const RIBBON_LOOP =
  "M-90,150 C150,30 500,20 590,250 C680,480 560,760 330,720 C150,690 60,560 150,480 C220,418 330,440 400,540";
const RIBBON_TAIL = "M400,540 C480,655 640,730 830,700 C960,680 1060,620 1180,560";
/** The stretch that lies on top of the cover's corner. */
const RIBBON_OVER =
  "M150,480 C220,418 330,440 400,540 C480,655 640,730 830,700 C960,680 1060,620 1180,560";

function Ribbon({ d }: { d: string }) {
  return (
    <g fill="none" strokeLinecap="butt" strokeLinejoin="round">
      <path d={d} stroke="var(--ink)" strokeWidth={98} />
      {STRIPES.map((c, i) => (
        <path key={c} d={d} stroke={c} strokeWidth={86 - i * 18} />
      ))}
    </g>
  );
}

/** Nested ellipses in stepped colours, like a heat reading. */
function Thermal({
  cx,
  cy,
  rotate,
  rx,
  ry,
  colors,
}: {
  cx: number;
  cy: number;
  rotate: number;
  rx: number;
  ry: number;
  colors: string[];
}) {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rotate})`}>
      {colors.map((c, i) => {
        const k = 1 - i / colors.length;
        return <ellipse key={i} rx={rx * k} ry={ry * (k * 0.92 + 0.08 * k * k)} fill={c} />;
      })}
    </g>
  );
}

/** Square pixels from rows of text, where X is a filled pixel. */
function Pixels({
  rows,
  x,
  y,
  px,
  fill,
}: {
  rows: string[];
  x: number;
  y: number;
  px: number;
  fill: string;
}) {
  return (
    <g fill={fill}>
      {rows.flatMap((row, j) =>
        row.split("").map((ch, i) =>
          ch === "X" ? (
            <rect key={`${i}-${j}`} x={x + i * px} y={y + j * px} width={px + 0.6} height={px + 0.6} />
          ) : null
        )
      )}
    </g>
  );
}

const SPARK = [
  "......X......",
  ".....X.X.....",
  ".....X.X.....",
  "....X...X....",
  "...X.....X...",
  ".XX.......XX.",
  "X...........X",
  ".XX.......XX.",
  "...X.....X...",
  "....X...X....",
  ".....X.X.....",
  ".....X.X.....",
  "......X......",
];
const PLUS = [".X.", "XXX", ".X."];

/** The year as a square quilt: one patch per day, coloured by how busy it was. */
function Quilt({ stats }: { stats: Stats }) {
  const levels = heatColumns(stats)
    .flat()
    .filter((l) => l >= 0);
  const cols = 20;
  const rows = Math.max(1, Math.ceil(levels.length / cols));
  const cell = Math.min(19, 350 / rows);
  const gap = 2;
  const fills = [
    "rgba(21, 20, 58, 0.08)",
    "var(--t-lime)",
    "var(--t-sun)",
    "var(--t-pink)",
    "var(--t-violet)",
  ];
  const w = cols * cell;
  const h = rows * cell;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {levels.map((l, i) => (
        <rect
          key={i}
          x={(i % cols) * cell}
          y={Math.floor(i / cols) * cell}
          width={cell - gap}
          height={cell - gap}
          fill={fills[l]}
        />
      ))}
    </svg>
  );
}

function Cover({ stats, avatarUrl }: { stats: Stats; avatarUrl?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className={s.cover}
      style={{ left: COVER.x, top: COVER.y, width: COVER.size, height: COVER.size }}
    >
      {avatarUrl && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={avatarUrl} alt="" onError={() => setFailed(true)} />
      ) : (
        <>
          <div className={`uw-type ${s.caption}`}>
            <span>{stats.year}, day by day</span>
            <span>
              {activeDays(stats)} of {stats.calendarData.length}
            </span>
          </div>
          <Quilt stats={stats} />
        </>
      )}
    </div>
  );
}

/** Font size that keeps a line of the headline inside the card. */
const fit = (text: string, max: number) => Math.min(max, Math.floor(936 / (text.length * 0.53)));

export default function RibbonCard({ stats, username, avatarUrl }: LayoutProps) {
  const best = bestDay(stats);
  const quiet = best.count === 0;
  const top = quiet ? "a quiet year" : `${fmt(best.count)} contributions`;
  const bottom = quiet ? "on the record" : `on ${best.label}`;
  const size = fit(top.length > bottom.length ? top : bottom, 96);

  return (
    <div className={s.root}>
      <svg className={s.art} width={ART_W} height={ART_H} viewBox={`0 0 ${ART_W} ${ART_H}`}>
        <Thermal
          cx={880}
          cy={150}
          rotate={-22}
          rx={360}
          ry={170}
          colors={["var(--t-violet)", "var(--t-pink)", "var(--t-sun)", "var(--t-lime)", "var(--paper)"]}
        />
        <Thermal
          cx={70}
          cy={700}
          rotate={24}
          rx={250}
          ry={128}
          colors={["var(--t-sky)", "var(--t-lime)", "var(--t-sun)", "var(--t-pink)"]}
        />

        {/* stepped blocks, tucked behind the cover */}
        <g>
          {[130, 185, 240, 295, 350, 405].map((w, i) => (
            <rect
              key={w}
              x={ART_W - w}
              y={352 + i * 44}
              width={w}
              height={44}
              fill={i === 2 ? "var(--accent)" : "var(--ink)"}
            />
          ))}
        </g>

        <Ribbon d={RIBBON_LOOP} />
        <Ribbon d={RIBBON_TAIL} />

        <Pixels rows={SPARK} x={58} y={188} px={15} fill="var(--ink)" />
        <Pixels rows={PLUS} x={268} y={150} px={13} fill="var(--paper)" />
      </svg>

      <Cover stats={stats} avatarUrl={avatarUrl} />

      {/* the ribbon again, only where it crosses the cover's corner */}
      <svg className={s.art} width={ART_W} height={ART_H} viewBox={`0 0 ${ART_W} ${ART_H}`}>
        <defs>
          <clipPath id="uw-ribbon-over">
            <rect x={306} y={0} width={ART_W} height={ART_H} />
          </clipPath>
        </defs>
        <g clipPath="url(#uw-ribbon-over)">
          <Ribbon d={RIBBON_OVER} />
        </g>
        <Pixels rows={PLUS} x={786} y={590} px={15} fill="var(--paper)" />
        <Pixels rows={PLUS} x={956} y={676} px={11} fill="var(--ink)" />
      </svg>

      <div className={s.words}>
        <div className={`uw-type ${s.label}`}>{quiet ? `my ${stats.year} in code` : "my biggest day"}</div>
        <h2 className={s.headline} style={{ fontSize: size }}>
          {top}
          <br />
          {bottom}
        </h2>
        <div className={s.who}>
          @{username} · {stats.year}
        </div>

        <div className={s.pairs}>
          <div>
            <span>contributions</span>
            <b>{fmt(stats.totalCommits)}</b>
          </div>
          <div>
            <span>longest streak</span>
            <b>{stats.longestStreak} days</b>
          </div>
          <div>
            <span>active days</span>
            <b>{activeDays(stats)}</b>
          </div>
        </div>
      </div>

      <footer className={s.foot}>
        <Wordmark size={46} />
        <span>{rankLabel(stats.commitRank)}</span>
      </footer>
    </div>
  );
}
