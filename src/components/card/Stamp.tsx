import { useId } from "react";
import type { Repo } from "@/lib/stats";

/** A small stable number from a name, so a repository always gets the same stamp. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The animals a stamp can carry. Files of the same name live in /public/stamps. */
const CREATURES = [
  "heron", "kingfisher", "red-fox", "otter", "frog", "dragonfly", "salmon", "beaver", "loon", "mallard",
  "moorhen", "canada-goose", "red-squirrel", "water-vole", "family",
];
/** The plants, weather and small finds that make up the rest. */
const FINDS = [
  "bulrush", "bog-cotton", "cherry-petal", "duckweed-drift", "feather", "first-frost", "first-snow", "frost-on-a-reed",
  "maple-leaf", "marsh-marigold", "meadowsweet", "mist", "moon-on-the-water", "new-year-lantern", "night-lily",
  "paper-boat", "rainbow", "shamrock", "shooting-star", "solstice-sun", "three-reeds", "turn-of-the-year",
  "water-lily-bud", "water-lily-open", "water-mint", "white-lotus", "willow-leaf", "yellow-iris",
];

/** Colour fields. A deep field takes the pale print of a picture, a bright one the dark print. */
const FIELDS: { field: string; deep: boolean }[] = [
  { field: "#ffd23f", deep: false },
  { field: "#123f33", deep: true },
  { field: "#ff9a76", deep: false },
  { field: "#16161c", deep: true },
  { field: "#ffc4d3", deep: false },
  { field: "#5a1730", deep: true },
  { field: "#c9f27b", deep: false },
  { field: "#3b1d5c", deep: true },
  { field: "#d9c8ff", deep: false },
  { field: "#14235e", deep: true },
];

const FONT = "'Bricolage Grotesque Variable', sans-serif";
const DARK = "#0d0d11";
const PALE = "#f6f1e4";

/** Which picture and colour each stamp in a row gets. No two in a row share either. */
function plan(row: Repo[]): { picture: string; tone: number }[] {
  const used = new Set<string>();
  const start = row.length ? hash(row[0].owner) : 0;
  return row.map((repo, i) => {
    const seed = hash(`${repo.owner}/${repo.name}`);
    // three stamps in five carry an animal
    const pool = (seed >>> 7) % 5 < 3 ? CREATURES : FINDS;
    let at = seed % pool.length;
    while (used.has(pool[at])) at = (at + 1) % pool.length;
    used.add(pool[at]);
    return { picture: pool[at], tone: (start + i * 3) % FIELDS.length };
  });
}

/**
 * A postage stamp for one repository: a halftone animal or pond find printed on a colour field.
 * The picture comes from the repository's name, so a repository keeps its stamp. The face value
 * is the commit count. Pass `row`, the stamps shown together, so neighbours differ.
 */
export function RepoStamp({ repo, year, size, row }: { repo: Repo; year: number; size: number; row?: Repo[] }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const all = row && row.includes(repo) ? row : [repo];
  const { picture, tone } = plan(all)[all.indexOf(repo)];
  const { field, deep } = FIELDS[tone];
  const ink = deep ? PALE : DARK;

  const w = size;
  const h = Math.round(size * 1.3);
  const m = w * 0.07;
  const iw = w - m * 2;
  const ih = h - m * 2;
  const r = w * 0.038;
  const holes: [number, number][] = [];
  const along = (len: number) => Math.max(5, Math.round(len / (r * 2.9)));
  const nx = along(w);
  const ny = along(h);
  for (let i = 0; i < nx; i++) holes.push([((i + 0.5) * w) / nx, 0], [((i + 0.5) * w) / nx, h]);
  for (let i = 0; i < ny; i++) holes.push([0, ((i + 0.5) * h) / ny], [w, ((i + 0.5) * h) / ny]);

  const value = String(repo.commits);
  const name = repo.name.length > 14 ? repo.name.slice(0, 13) + "…" : repo.name;
  const pad = iw * 0.07;
  const big = iw * 0.24;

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
          <rect width={w} height={h} fill={PALE} />
          <rect x={m} y={m} width={iw} height={ih} fill={field} />
          <text x={m + pad} y={m + pad + big * 0.74} fill={ink} fontFamily={FONT} fontWeight="800" fontSize={big} letterSpacing="-0.04em" style={{ fontStretch: "75%" }}>
            {value}
          </text>
          <text x={m + iw - pad} y={m + pad + iw * 0.07} textAnchor="end" fill={ink} fontFamily={FONT} fontWeight="700" fontSize={iw * 0.062} letterSpacing="0.14em">
            {year}
          </text>
          <text
            x={m + iw / 2}
            y={m + ih - pad}
            textAnchor="middle"
            fill={ink}
            fontFamily={FONT}
            fontWeight="800"
            fontSize={Math.min(iw * 0.085, (iw - pad * 2) / (name.length * 0.72))}
            letterSpacing="0.1em"
            style={{ textTransform: "uppercase" }}
          >
            {name}
          </text>
        </g>
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/stamps/${picture}${deep ? "-light" : ""}.webp`}
        alt=""
        draggable={false}
        style={{
          position: "absolute",
          left: m + iw * 0.07,
          top: m + ih * 0.23,
          width: iw * 0.86,
          height: ih * 0.6,
          maxWidth: "none",
          objectFit: "contain",
          objectPosition: "center bottom",
        }}
      />
    </div>
  );
}
