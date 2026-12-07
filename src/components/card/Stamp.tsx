import { useEffect, useId, useState } from "react";
import type { PieceName } from "ascii.rest";
import AsciiPiece from "@/components/AsciiPiece";
import type { Repo } from "@/lib/stats";
import { RIBBONS, plan } from "@/lib/stampPlan";

const FONT = "'Allo', sans-serif";
const DARK = "#0d0d11";
const PALE = "#f6f1e4";

const painted = new Map<string, string>();

/** Keyword pictures, fetched once and kept as data URLs so they survive image export. */
const fetched = new Map<string, Promise<string>>();
function iconUrl(name: string): Promise<string> {
  let wait = fetched.get(name);
  if (!wait) {
    wait = fetch(`/stamps/icons/${name}.svg`)
      .then((response) => response.text())
      .then((svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
    fetched.set(name, wait);
  }
  return wait;
}

/**
 * Paint the repository's year as ribbons: the weeks run up the stamp, and busy weeks pull the
 * bands into bright rings. The same drawing as the share cards, small, with its grain baked in.
 */
function paintField(weeks: number[], inks: number[][], seed: number): string {
  const key = `${seed}:${inks[0].join()}`;
  const hit = painted.get(key);
  if (hit) return hit;
  const W = 220;
  const H = 286;
  const top = Math.max(1, ...weeks);
  const soft = weeks.map((_, i) => {
    let sum = 0;
    let weight = 0;
    for (let d = -4; d <= 4; d++) {
      const w = Math.exp(-(d * d) / 6);
      sum += ((weeks[i + d] ?? 0) / top) * w;
      weight += w;
    }
    return sum / weight;
  });
  const sample = (t: number) => {
    const x = Math.max(0, Math.min(soft.length - 1.001, t * (soft.length - 1)));
    const x0 = Math.floor(x);
    return soft[x0] * (1 - (x - x0)) + soft[x0 + 1] * (x - x0);
  };
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(W, H);
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const a = (seed % 7) * 0.9;
  for (let py = 0; py < H; py++)
    for (let px = 0; px < W; px++) {
      const u = px / W;
      const v = py / H;
      const bend = v + 0.16 * Math.sin(u * 5.3 + a) + 0.07 * Math.sin(u * 11 - v * 4 + a * 2);
      const level = sample(1 - bend) * 0.9 + 0.32 * Math.sin(u * 2.6 + v * 3.4 + a) + 0.22 * Math.sin(v * 5.2 - u * 1.4 + a * 1.7) + 0.6;
      const lit = Math.pow(0.5 + 0.5 * Math.cos(6.2832 * (level * 1.15)), 1.3);
      const turn = ((((level * 3.2) % 1) + 1) % 1) * inks.length;
      const from = inks[Math.floor(turn) % inks.length];
      const to = inks[(Math.floor(turn) + 1) % inks.length];
      const mix = smooth(turn - Math.floor(turn));
      const grain = (Math.random() - 0.5) * (14 + 40 * lit);
      const i = (py * W + px) * 4;
      for (let c = 0; c < 3; c++) {
        const base = [17, 16, 21][c];
        image.data[i + c] = base + (from[c] * (1 - mix) + to[c] * mix - base) * lit + grain;
      }
      image.data[i + 3] = 255;
    }
  ctx.putImageData(image, 0, 0);
  const url = canvas.toDataURL("image/jpeg", 0.9);
  painted.set(key, url);
  return url;
}

/**
 * A postage stamp for one repository: an animal, plant or pond find over that repository's own year, painted as
 * slowly drifting ribbons. The picture comes from the repository's name, so a repository keeps its
 * stamp. The face value is the commit count. Pass `row`, the stamps shown together, so neighbours
 * differ. With `live` off the moving-type creatures are left out; with `still` the ribbons hold.
 */
export function RepoStamp({ repo, year, size, row, live = true, still = false }: { repo: Repo; year: number; size: number; row?: Repo[]; live?: boolean; still?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const all = row && row.includes(repo) ? row : [repo];
  const { picture, tone, seed } = plan(all)[all.indexOf(repo)];
  const [field, setField] = useState<string | null>(null);
  useEffect(() => {
    // A repository with no weekly numbers still gets ribbons, shaped by its name.
    const weeks = repo.weeks?.length ? repo.weeks : Array.from({ length: 53 }, (_, i) => 1 + Math.sin(i * 0.4 + seed) + Math.sin(i * 0.13 + seed * 2));
    // one at a time, between frames, so a page of stamps never holds up scrolling
    let live = true;
    const paint = () => live && setField(paintField(weeks, RIBBONS[tone], seed));
    const idle = (window as unknown as { requestIdleCallback?: (run: () => void) => number }).requestIdleCallback;
    const timer = idle ? idle(paint) : window.setTimeout(paint, 30);
    return () => {
      live = false;
      if (!idle) window.clearTimeout(timer);
    };
  }, [repo.weeks, tone, seed]);

  const [icon, setIcon] = useState("");
  useEffect(() => {
    if (picture.kind !== "icon") return;
    let live = true;
    iconUrl(picture.name).then((url) => live && setIcon(url), () => {});
    return () => {
      live = false;
    };
  }, [picture.kind, picture.name]);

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
  const shade = "0 0 0.5em rgba(13, 13, 17, 0.9), 0 0 0.15em rgba(13, 13, 17, 0.9)";
  const text = { position: "absolute", color: PALE, fontFamily: FONT, lineHeight: 1, textShadow: shade } as const;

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
          <rect x={m} y={m} width={iw} height={ih} fill={DARK} />
        </g>
      </svg>
      <div style={{ position: "absolute", left: m, top: m, width: iw, height: ih, overflow: "hidden", background: DARK }}>
        {field && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={field} alt="" draggable={false} className={still ? "stamp-field stamp-field-still" : "stamp-field"} style={still ? undefined : { animationDelay: `${-(seed % 17)}s` }} />
        )}
        {/* everything printed over the ribbons sits in its own layer, so it always stays on top */}
        <div style={{ position: "absolute", inset: 0, zIndex: 1, transform: "translateZ(0)" }}>
        {/* a pool of shade so the animal reads against any ribbon */}
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 62% 46% at 50% 54%, rgba(13,13,17,0.86) 0%, rgba(13,13,17,0.62) 55%, rgba(13,13,17,0) 100%)" }} />
        {picture.kind === "typed" && live && (
          <div style={{ position: "absolute", left: iw * 0.06, top: ih * 0.24, width: iw * 0.88, height: ih * 0.58, color: PALE }}>
            <AsciiPiece name={picture.name as PieceName} width={iw * 0.88} height={ih * 0.58} />
          </div>
        )}
        {picture.kind === "print" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/stamps/${picture.name}-light.webp`}
            alt=""
            draggable={false}
            style={{ position: "absolute", left: iw * 0.09, top: ih * 0.25, width: iw * 0.82, height: ih * 0.56, maxWidth: "none", objectFit: "contain", objectPosition: "center bottom" }}
          />
        )}
        {picture.kind === "icon" && icon && (
          // a solid shape that breaks into halftone dots towards its foot, like the prints
          <div className="stamp-icon" style={{ left: (iw - iw * 0.66) / 2, top: ih * 0.24, width: iw * 0.66, height: iw * 0.66, ["--icon" as string]: icon, ["--dot" as string]: `${Math.max(2.4, iw * 0.022)}px` }}>
            <i />
            <b />
          </div>
        )}
        <span style={{ ...text, left: pad, top: pad * 0.8, fontWeight: 800, fontSize: iw * 0.24, letterSpacing: "-0.04em", fontStretch: "75%" }}>{value}</span>
        <span style={{ ...text, right: pad, top: pad, fontWeight: 700, fontSize: iw * 0.062, letterSpacing: "0.14em" }}>{year}</span>
        <span
          style={{
            ...text,
            left: 0,
            right: 0,
            bottom: pad,
            textAlign: "center",
            fontWeight: 800,
            fontSize: Math.min(iw * 0.085, (iw - pad * 2) / (name.length * 0.72)),
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            whiteSpace: "nowrap",
          }}
        >
          {name}
        </span>
        </div>
      </div>
    </div>
  );
}
