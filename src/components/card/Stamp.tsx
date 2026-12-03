import { useEffect, useId, useState } from "react";
import { INKS } from "@/components/card/layouts/Melt";
import type { Theme } from "@/components/card/types";
import { paintWeeks } from "@/lib/fields";
import type { Repo } from "@/lib/stats";

/** A small stable number from a name, so a repository always gets the same stamp. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

const FONT = "'Bricolage Grotesque Variable', sans-serif";
const PAPER = "#f8f4ea";
const DARK = "#151419";

/**
 * A postage stamp for one repository. The picture is drawn in type from that repository's own
 * year (its commits, week by week), the face value is the number of commits, and the name is
 * lettered along the bottom.
 */
export function RepoStamp({ repo, year, size, theme }: { repo: Repo; year: number; size: number; theme: Theme }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const seed = hash(`${repo.owner}/${repo.name}`);
  const [art, setArt] = useState("");
  useEffect(() => {
    // Without weekly data, spread the commits over a rhythm taken from the name.
    const weeks = repo.weeks?.some((w) => w > 0)
      ? repo.weeks
      : Array.from({ length: 53 }, (_, w) => 1 + Math.sin(w * 0.35 + (seed % 60)) + Math.sin(w * 0.11 + (seed % 17)));
    const inks = INKS[theme];
    const start = seed % inks.length;
    setArt(paintWeeks(weeks, [inks[start], inks[(start + 1) % inks.length], inks[(start + 2) % inks.length]], seed));
  }, [repo, theme, seed]);

  const w = size;
  const h = Math.round(size * 1.3);
  const r = w * 0.038;
  const holes: [number, number][] = [];
  const along = (len: number) => Math.max(5, Math.round(len / (r * 2.9)));
  const nx = along(w);
  const ny = along(h);
  for (let i = 0; i < nx; i++) holes.push([((i + 0.5) * w) / nx, 0], [((i + 0.5) * w) / nx, h]);
  for (let i = 0; i < ny; i++) holes.push([0, ((i + 0.5) * h) / ny], [w, ((i + 0.5) * h) / ny]);

  // the printed area: the picture, and a band for the lettering
  const m = w * 0.075;
  const iw = w - m * 2;
  const ih = h - m * 2;
  const band = ih * 0.25;
  const win = { x: m, y: m, w: iw, h: ih - band };
  const arch = `M${win.x} ${win.y} h${win.w} v${win.h} h${-win.w} Z`;
  const ink = INKS[theme][seed % 4];
  const tint = `rgb(${ink.map((c) => Math.round(c + (255 - c) * 0.72)).join(",")})`;
  const deep = `rgb(${ink.map((c) => Math.round(c * 0.28)).join(",")})`;
  const name = repo.name.length > 15 ? repo.name.slice(0, 14) + "…" : repo.name;
  const nameSize = Math.min(iw * 0.115, (iw * 0.9) / (name.length * 0.66));
  const value = String(repo.commits);

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", overflow: "visible" }}>
      <defs>
        <mask id={`${id}m`}>
          <rect width={w} height={h} fill="#fff" />
          {holes.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#000" />
          ))}
        </mask>
        <clipPath id={`${id}a`}>
          <path d={arch} />
        </clipPath>
      </defs>
      <g mask={`url(#${id}m)`}>
        <rect width={w} height={h} fill={PAPER} />
        <rect x={m} y={m} width={iw} height={ih} fill={tint} />
        {/* the picture */}
        <path d={arch} fill={DARK} />
        {art && <image href={art} x={win.x} y={win.y} width={win.w} height={win.h} preserveAspectRatio="none" clipPath={`url(#${id}a)`} />}
        {/* face value */}
        <text x={m + iw * 0.07} y={m + ih - band * 0.2} fill={deep} fontFamily={FONT} fontWeight="800" fontSize={band * 0.66} letterSpacing="-0.04em" style={{ fontStretch: "75%" }}>
          {value}
        </text>
        {/* the name and what it is written in */}
        <text x={m + iw * 0.93} y={m + ih - band * 0.22} textAnchor="end" fill={deep} fontFamily={FONT} fontWeight="800" fontSize={Math.min(iw * 0.085, (iw * 0.8 - value.length * band * 0.4) / (Math.min(name.length, 12) * 0.66))} letterSpacing="0.04em" style={{ textTransform: "uppercase" }}>
          {name.length > 12 ? name.slice(0, 11) + "…" : name}
        </text>
      </g>
    </svg>
  );
}
