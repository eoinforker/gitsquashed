import { useId } from "react";
import type { PieceName } from "ascii.rest";
import AsciiPiece from "@/components/AsciiPiece";
import type { Repo } from "@/lib/stats";

/** A small stable number from a name, so a repository always gets the same stamp. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The pictures a stamp can carry: creatures, scenes, nature, space, physics, shapes and patterns. */
const PICTURES: PieceName[] = [
  "aquarium", "butterfly", "cat", "fox", "jellyfish", "owl", "snake", "spider", "starlings", "whale",
  "alpine-dawn", "aurora-fjord", "deep-reef", "desert-night", "earthrise", "kyoto-dusk", "lantern-lake",
  "marine-drive", "misty-forest", "night-coast", "ocean-sunset", "storm-plains", "taj-dawn", "tokyo-rain",
  "varanasi-ghats", "aurora", "bonsai", "campfire", "cherry-blossom", "contour-map", "fern", "fireflies",
  "fractal-tree", "landscape", "lightning", "rain", "ruled-mountains", "sea-swell", "snowfall", "sunrise",
  "wind", "analog-clock", "candle", "coffee", "ferris-wheel", "hawa-mahal", "hourglass", "kite", "lava-lamp",
  "lighthouse", "skyline", "sundial", "train", "vinyl", "windmill", "black-hole", "earth", "eclipse", "galaxy",
  "moon-phases", "planet", "rocket", "saptarishi", "solar-system", "starfield", "three-body", "bouncing-balls",
  "chladni", "double-pendulum", "falling-sand", "flag", "fountain", "harmonograph", "lorenz", "newtons-cradle",
  "pendulum-wave", "plucked-string", "pond-ripples", "smoke", "wave-interference", "cube", "dna-helix",
  "donut", "gyroscope", "heart", "icosahedron", "mobius-strip", "spring", "tesseract", "torus-knot",
  "twisted-ring", "fireworks", "rotozoomer", "sparks", "synthwave", "tunnel", "epicycles", "flow-field",
  "glider-gun", "hilbert-curve", "julia-set", "langtons-ant", "mandelbrot", "maze", "plasma",
  "reaction-diffusion", "rule-30", "sierpinski", "voronoi",
];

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
/** Ink for the pictures that are drawn in one colour. */
const INKS = ["#ffd86b", "#8fe3d0", "#ff9ec4", "#b9a8ff", "#9fd0ff", "#d6f06a", "#ffb489", "#f3eee3"];

const FONT = "'Bricolage Grotesque Variable', sans-serif";
const DARK = "#0d0d11";

/**
 * A postage stamp for one repository, with a small animated ASCII picture on it. Which picture,
 * its ink and the paper all come from the repository's name, so a repository keeps its stamp.
 * The face value is the commit count. With `live` off the picture is left dark.
 */
export function RepoStamp({ repo, year, size, live = true }: { repo: Repo; year: number; size: number; live?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const seed = hash(`${repo.owner}/${repo.name}`);
  const picture = PICTURES[seed % PICTURES.length];
  const [paper, deep] = PAPERS[(seed >>> 9) % PAPERS.length];
  const ink = INKS[(seed >>> 13) % INKS.length];

  // a landscape stamp: the picture, then a band for the lettering
  const w = size;
  const m = w * 0.06;
  const iw = w - m * 2;
  const art = iw * 0.56;
  const band = w * 0.16;
  const h = Math.round(m * 2 + art + band);
  const r = w * 0.03;
  const holes: [number, number][] = [];
  const along = (len: number) => Math.max(5, Math.round(len / (r * 2.9)));
  const nx = along(w);
  const ny = along(h);
  for (let i = 0; i < nx; i++) holes.push([((i + 0.5) * w) / nx, 0], [((i + 0.5) * w) / nx, h]);
  for (let i = 0; i < ny; i++) holes.push([0, ((i + 0.5) * h) / ny], [w, ((i + 0.5) * h) / ny]);

  const value = String(repo.commits);
  const name = repo.name.length > 16 ? repo.name.slice(0, 15) + "…" : repo.name;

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
          <rect x={m} y={m} width={iw} height={art} fill={DARK} />
          <rect x={m} y={m + art} width={iw} height={band} fill={deep} />
          <text x={m + iw * 0.04} y={m + art + band * 0.74} fill={DARK} fontFamily={FONT} fontWeight="800" fontSize={band * 0.72} letterSpacing="-0.04em" style={{ fontStretch: "75%" }}>
            {value}
          </text>
          <text
            x={m + iw * 0.96}
            y={m + art + band * 0.5}
            textAnchor="end"
            fill={DARK}
            fontFamily={FONT}
            fontWeight="800"
            fontSize={Math.min(band * 0.36, (iw * 0.86 - value.length * band * 0.42) / (name.length * 0.66))}
            letterSpacing="0.04em"
            style={{ textTransform: "uppercase" }}
          >
            {name}
          </text>
          <text x={m + iw * 0.96} y={m + art + band * 0.86} textAnchor="end" fill={DARK} fontFamily={FONT} fontWeight="600" fontSize={band * 0.24} letterSpacing="0.14em" opacity="0.75">
            {year}
          </text>
        </g>
      </svg>
      {live && (
        <div style={{ position: "absolute", left: m, top: m, width: iw, height: art, overflow: "hidden", color: ink }}>
          <AsciiPiece name={picture} width={iw} height={art} />
        </div>
      )}
    </div>
  );
}
