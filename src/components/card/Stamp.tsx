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
 * A postage stamp for one repository. The picture is painted from that repository's own year
 * (its commits, week by week), the face value is the number of commits, and the name is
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
  const h = Math.round(size * 1.24);
  const r = w * 0.04;
  const holes: [number, number][] = [];
  const along = (len: number) => Math.max(5, Math.round(len / (r * 2.9)));
  const nx = along(w);
  const ny = along(h);
  for (let i = 0; i < nx; i++) holes.push([((i + 0.5) * w) / nx, 0], [((i + 0.5) * w) / nx, h]);
  for (let i = 0; i < ny; i++) holes.push([0, ((i + 0.5) * h) / ny], [w, ((i + 0.5) * h) / ny]);

  const m = w * 0.085;
  const iw = w - m * 2;
  const ih = h - m * 2;
  const band = ih * 0.19;
  const name = repo.name.length > 15 ? repo.name.slice(0, 14) + "…" : repo.name;
  const nameSize = Math.min(iw * 0.115, (iw * 0.86) / (name.length * 0.68));

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", overflow: "visible" }}>
      <mask id={id}>
        <rect width={w} height={h} fill="#fff" />
        {holes.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill="#000" />
        ))}
      </mask>
      <g mask={`url(#${id})`}>
        <rect width={w} height={h} fill={PAPER} />
        <rect x={m} y={m} width={iw} height={ih - band} fill={DARK} />
        {art && <image href={art} x={m} y={m} width={iw} height={ih - band} preserveAspectRatio="none" />}
        <rect x={m} y={m} width={iw * 0.44} height={ih * 0.14} fill={PAPER} />
        <text x={m + iw * 0.04} y={m + ih * 0.105} fill={DARK} fontFamily={FONT} fontWeight="800" fontSize={iw * 0.15} letterSpacing="-0.04em" style={{ fontStretch: "75%" }}>
          {repo.commits}
          <tspan fontSize={iw * 0.07} fontWeight="700" dx={iw * 0.012}>
            c
          </tspan>
        </text>
        <text x={m + iw / 2} y={m + ih - band * 0.42} textAnchor="middle" fill={DARK} fontFamily={FONT} fontWeight="800" fontSize={nameSize} letterSpacing="0.06em" style={{ textTransform: "uppercase" }}>
          {name}
        </text>
        <text x={m + iw / 2} y={m + ih - band * 0.08} textAnchor="middle" fill={DARK} fontFamily={FONT} fontWeight="600" fontSize={iw * 0.05} letterSpacing="0.16em" opacity="0.7" style={{ textTransform: "uppercase" }}>
          {repo.language ? `${repo.language} · ${year}` : year}
        </text>
      </g>
    </svg>
  );
}
