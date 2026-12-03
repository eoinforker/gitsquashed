import { useId } from "react";
import type { Repo } from "@/lib/stats";

/**
 * The pictures on the stamps: plates from Köhler's Medizinal-Pflanzen (1887), which are in the
 * public domain. The files live in /public/plates.
 */
const PLATES = [
  "rosa-centifolia",
  "rubus-idaeus",
  "vitis-vinifera",
  "crocus-sativus",
  "olea-europaea",
  "myristica-fragrans",
  "juglans-regia",
  "tussilago-farfara",
  "nigella-sativa",
  "ipomoea-purga",
];

/** Paper tints the plates are printed on, and the ink used for the lettering. */
const TINTS = ["#f3e6c8", "#dbe6cb", "#d2deec", "#f1d3d2", "#e5d9ee", "#f6dcbc", "#d5e7e2", "#efe7ae"];
const INK = "#1d2433";

/** A small stable number from a name, so a repository always gets the same stamp. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

const FONT = "'Bricolage Grotesque Variable', sans-serif";

/**
 * A postage stamp for one repository: a botanical plate chosen by the repository's name,
 * printed on tinted paper, with the commits as its face value and the name lettered below.
 * Pass `sheet` (the owner's name) and `nth` (its place) when several stamps sit together.
 */
export function RepoStamp({ repo, year, size, nth = 0, sheet = "" }: { repo: Repo; year: number; size: number; nth?: number; sheet?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const w = size;
  const h = Math.round(size * 1.24);
  const seed = hash(`${repo.owner}/${repo.name}`);
  // On a sheet, start from a plate picked by the sheet's owner and step through them, so none repeats.
  const plate = PLATES[((sheet ? hash(sheet) : seed >>> 3) + nth * 3) % PLATES.length];
  const tint = TINTS[(seed >>> 8) % TINTS.length];

  // perforations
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
  const band = ih * 0.17;
  const name = repo.name.length > 15 ? repo.name.slice(0, 14) + "…" : repo.name;
  const nameSize = Math.min(iw * 0.115, (iw * 0.84) / (name.length * 0.68));

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", overflow: "visible" }}>
      <defs>
        <mask id={`${id}m`}>
          <rect width={w} height={h} fill="#fff" />
          {holes.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#000" />
          ))}
        </mask>
        <clipPath id={`${id}c`}>
          <rect x={m} y={m} width={iw} height={ih - band} />
        </clipPath>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8fbe" />
          <stop offset="0.3" stopColor="#ffd86b" />
          <stop offset="0.55" stopColor="#7be3d0" />
          <stop offset="0.8" stopColor="#8fa8ff" />
          <stop offset="1" stopColor="#d59bff" />
        </linearGradient>
      </defs>
      <g mask={`url(#${id}m)`}>
        <rect width={w} height={h} fill="#f8f4ea" />
        <rect x={m} y={m} width={iw} height={ih} fill={tint} />
        {/* the plate, printed onto the tinted paper */}
        <image
          href={`/plates/${plate}.jpg`}
          x={m}
          y={m}
          width={iw}
          height={ih - band}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${id}c)`}
          style={{ mixBlendMode: "multiply" }}
        />
        {/* a foil rule round the picture */}
        <rect x={m + iw * 0.03} y={m + iw * 0.03} width={iw * 0.94} height={ih - iw * 0.06} fill="none" stroke={`url(#${id}f)`} strokeWidth={w * 0.012} />
        <rect x={m} y={m} width={iw * 0.4} height={ih * 0.13} fill={tint} />
        <text x={m + iw * 0.07} y={m + ih * 0.1} fill={INK} fontFamily={FONT} fontWeight="800" fontSize={iw * 0.15} letterSpacing="-0.04em" style={{ fontStretch: "75%" }}>
          {repo.commits}
          <tspan fontSize={iw * 0.07} fontWeight="700" dx={iw * 0.012}>
            c
          </tspan>
        </text>
        <text x={m + iw / 2} y={m + ih - band * 0.5} textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="800" fontSize={nameSize} letterSpacing="0.06em" style={{ textTransform: "uppercase" }}>
          {name}
        </text>
        <text x={m + iw / 2} y={m + ih - band * 0.17} textAnchor="middle" fill={INK} fontFamily={FONT} fontWeight="600" fontSize={iw * 0.05} letterSpacing="0.16em" opacity="0.75" style={{ textTransform: "uppercase" }}>
          {repo.language ? `${repo.language} · ${year}` : year}
        </text>
      </g>
    </svg>
  );
}
