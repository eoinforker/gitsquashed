import { useId } from "react";
import AsciiLife, { Creature } from "@/components/AsciiLife";
import type { Repo } from "@/lib/stats";

/** A small stable number from a name, so a repository always gets the same stamp. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** What can live on a stamp, and the colourings each comes in. */
const HABITATS: [Creature, string[]][] = [
  ["koi", ["kohaku", "sanke", "showa", "ogon", "chagoi"]],
  ["butterfly", ["azure", "amber", "lime", "rose"]],
  ["frog", ["leaf", "dart", "moss", "tomato"]],
  ["jellyfish", ["neon", "moon", "ember", "violet"]],
  ["dragonfly", ["emerald", "sapphire", "ruby", "gold"]],
];
/** Night colours behind the creatures that live in the air or the open sea. */
const SKIES = ["#101a33", "#1c1230", "#12241c", "#2a1420", "#0f2230"];
/** Paper colours. Each stamp is printed on one, with its lettering band a shade deeper. */
const PAPERS: [string, string][] = [
  ["#f8f4ea", "#eadfc6"],
  ["#f9dcc4", "#f2bd94"],
  ["#d8eadf", "#aed6c0"],
  ["#e3dcf5", "#c3b5ea"],
  ["#fbd5dc", "#f5a9b8"],
  ["#dcebf7", "#aed0ee"],
  ["#f4eeb4", "#e6da72"],
  ["#e9f3c2", "#cfe480"],
];

const FONT = "'Bricolage Grotesque Variable', sans-serif";
const DARK = "#0d0d11";

/**
 * A postage stamp for one repository, with something alive on it. Which creature, and its
 * colouring, come from the repository's name; how many there are comes from how many commits
 * it had. The face value is the commit count. With `live` off the picture is left dark.
 */
export function RepoStamp({ repo, year, size, live = true }: { repo: Repo; year: number; size: number; live?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const seed = hash(`${repo.owner}/${repo.name}`);
  const [scene, palettes] = HABITATS[seed % HABITATS.length];
  const palette = palettes[(seed >>> 5) % palettes.length];
  // one creature for a quiet repository, up to five for a busy one
  const count = Math.max(1, Math.min(5, Math.round(Math.log10(repo.commits + 1) * 1.7)));

  const [paper, deep] = PAPERS[(seed >>> 9) % PAPERS.length];
  const sky = SKIES[(seed >>> 13) % SKIES.length];

  const w = size;
  const h = Math.round(size * 1.3);
  const r = w * 0.038;
  const holes: [number, number][] = [];
  const along = (len: number) => Math.max(5, Math.round(len / (r * 2.9)));
  const nx = along(w);
  const ny = along(h);
  for (let i = 0; i < nx; i++) holes.push([((i + 0.5) * w) / nx, 0], [((i + 0.5) * w) / nx, h]);
  for (let i = 0; i < ny; i++) holes.push([0, ((i + 0.5) * h) / ny], [w, ((i + 0.5) * h) / ny]);

  const m = w * 0.075;
  const iw = w - m * 2;
  const ih = h - m * 2;
  const band = ih * 0.23;
  const value = String(repo.commits);
  const name = repo.name.length > 12 ? repo.name.slice(0, 11) + "…" : repo.name;

  return (
    <div style={{ position: "relative", width: w, height: h }}>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", overflow: "visible" }}>
        <mask id={id}>
          <rect width={w} height={h} fill="#fff" />
          {holes.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#000" />
          ))}
        </mask>
        <g mask={`url(#${id})`}>
          <rect width={w} height={h} fill={paper} />
          <rect x={m} y={m} width={iw} height={ih - band} fill={sky} />
          <rect x={m} y={m + ih - band} width={iw} height={band} fill={deep} />
          <text x={m + iw * 0.07} y={m + ih - band * 0.24} fill={DARK} fontFamily={FONT} fontWeight="800" fontSize={band * 0.68} letterSpacing="-0.04em" style={{ fontStretch: "75%" }}>
            {value}
          </text>
          <text
            x={m + iw * 0.93}
            y={m + ih - band * 0.5}
            textAnchor="end"
            fill={DARK}
            fontFamily={FONT}
            fontWeight="800"
            fontSize={Math.min(iw * 0.085, (iw * 0.8 - value.length * band * 0.4) / (name.length * 0.66))}
            letterSpacing="0.04em"
            style={{ textTransform: "uppercase" }}
          >
            {name}
          </text>
          <text x={m + iw * 0.93} y={m + ih - band * 0.18} textAnchor="end" fill={DARK} fontFamily={FONT} fontWeight="600" fontSize={iw * 0.06} letterSpacing="0.14em" opacity="0.75">
            {year}
          </text>
        </g>
      </svg>
      {live && (
        <div style={{ position: "absolute", left: m, top: m, width: iw, height: ih - band, overflow: "hidden" }}>
          <AsciiLife
            scene={scene}
            options={{ palette, count, seed: (seed % 997) + 1, cols: size < 150 ? 17 : 26, size: size < 150 ? 3.4 : 2.5, farDepth: 0.85, fog: 0.1, pointer: "none", stay: true, fps: 24, maxDpr: 2, background: sky, bloom: 0.35 }}
          />
        </div>
      )}
    </div>
  );
}
