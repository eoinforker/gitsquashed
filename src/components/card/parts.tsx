import { CSSProperties, ReactNode, useEffect, useId, useState } from "react";
import { BRAND_PREFIX, BRAND_WORD } from "@/lib/brand";

/** A small repeatable random source, so torn edges look the same on every render. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** A ragged line from x=0 to x=width around y=0, as SVG points. */
function raggedLine(width: number, seed: number, rough: number): [number, number][] {
  const rand = seeded(seed);
  const pts: [number, number][] = [];
  let x = 0;
  let drift = 0;
  while (x < width) {
    drift = drift * 0.82 + (rand() - 0.5) * rough;
    pts.push([x, drift + (rand() - 0.5) * rough * 0.35]);
    x += 9 + rand() * 16;
  }
  pts.push([width, drift]);
  return pts;
}

/**
 * A sheet of torn coloured paper. The torn edge is at the top unless `edge` is "bottom".
 * `slope` tilts the tear (px of rise across the width). Children sit on the sheet.
 */
export function Torn({
  width,
  height,
  color,
  edge = "top",
  seed = 7,
  slope = 0,
  style,
  children,
}: {
  width: number;
  height: number;
  color: string;
  edge?: "top" | "bottom";
  seed?: number;
  slope?: number;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const margin = 46;
  const line = (s: number, rough: number, lift: number) =>
    raggedLine(width, s, rough)
      .map(([x, y]) => `${x.toFixed(1)},${(margin + y + lift - (slope * x) / width).toFixed(1)}`)
      .join(" L");
  const sheet = (pts: string) => `M0,${height + margin} L${pts} L${width},${height + margin} Z`;
  return (
    <div className="uw-torn" style={{ width, height, ...style }}>
      <svg
        width={width}
        height={height + margin}
        viewBox={`0 0 ${width} ${height + margin}`}
        style={{
          position: "absolute",
          left: 0,
          top: edge === "top" ? -margin : 0,
          transform: edge === "bottom" ? "scaleY(-1)" : undefined,
        }}
      >
        {/* the white fibre that shows where paper tears */}
        <path d={sheet(line(seed + 11, 20, -9))} fill="#ffffff" opacity="0.92" />
        <path d={sheet(line(seed, 17, 0))} fill={color} />
      </svg>
      <div className="uw-torn-body">{children}</div>
    </div>
  );
}

/** A strip of tape with typewriter lettering. */
export function Tape({
  children,
  color,
  rotate = -2,
  style,
}: {
  children: ReactNode;
  color?: string;
  rotate?: number;
  style?: CSSProperties;
}) {
  return (
    <div className="uw-tape" style={{ background: color, transform: `rotate(${rotate}deg)`, ...style }}>
      {children}
    </div>
  );
}

/** Paper grain over the whole card. Put it last so it sits on top. */
export function Grain({ dark = false }: { dark?: boolean }) {
  return (
    <svg className={dark ? "uw-grain uw-grain-dark" : "uw-grain"} width="100%" height="100%">
      <filter id="uw-grain-f" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#uw-grain-f)" />
    </svg>
  );
}

/**
 * The avatar as a postage stamp: perforated paper with the picture inside.
 * Without one it shows an animal. (The name is historical: it used to be an arch.)
 */
export function Arch({ username, url, size }: { username: string; url?: string; size: number }) {
  const [failed, setFailed] = useState(false);
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const w = size;
  const h = Math.round(size * 1.16);
  const r = size * 0.045;
  const holes: [number, number][] = [];
  const along = (len: number) => Math.max(4, Math.round(len / (r * 2.9)));
  const nx = along(w);
  const ny = along(h);
  for (let i = 0; i < nx; i++) {
    const x = ((i + 0.5) * w) / nx;
    holes.push([x, 0], [x, h]);
  }
  for (let i = 0; i < ny; i++) {
    const y = ((i + 0.5) * h) / ny;
    holes.push([0, y], [w, y]);
  }
  const pad = size * 0.12;
  return (
    <div className="uw-stamp" style={{ width: w, height: h }}>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <mask id={`uw-stamp-${id}`}>
          <rect width={w} height={h} fill="#fff" />
          {holes.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="#000" />
          ))}
        </mask>
        <rect width={w} height={h} fill="#ffffff" mask={`url(#uw-stamp-${id})`} />
      </svg>
      <div
        className="uw-arch"
        style={{ left: pad, top: pad, right: pad, bottom: pad, fontSize: size * 0.46 }}
      >
        {url && !failed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" onError={() => setFailed(true)} />
        ) : (
          <StandIn username={username} />
        )}
      </div>
    </div>
  );
}

export function Wordmark({ size = 54 }: { size?: number }) {
  return (
    <div className="uw-wordmark" style={{ fontSize: size }}>
      <span className="uw-wordmark-gh">{BRAND_PREFIX}</span>
      {BRAND_WORD}
      <i>.</i>
    </div>
  );
}

/** A hand-cut six-armed asterisk. */
export function Asterisk({ size = 40, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" style={{ flex: "none" }}>
      <g stroke={color} strokeWidth="6.5" strokeLinecap="round">
        <path d="M20 4v32M6.5 11.5l27 17M33.5 11.5l-27 17" />
      </g>
    </svg>
  );
}

/** A many-pointed sticker burst. */
export function Burst({
  size,
  fill,
  points = 14,
  children,
  style,
}: {
  size: number;
  fill: string;
  points?: number;
  children?: ReactNode;
  style?: CSSProperties;
}) {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? 50 : 39;
    const a = (Math.PI * i) / points;
    pts.push(`${(50 + r * Math.sin(a)).toFixed(2)},${(50 - r * Math.cos(a)).toFixed(2)}`);
  }
  return (
    <div className="uw-burst" style={{ width: size, height: size, ...style }}>
      <svg width={size} height={size} viewBox="0 0 100 100">
        <polygon points={pts.join(" ")} fill={fill} />
      </svg>
      <div className="uw-burst-body">{children}</div>
    </div>
  );
}

export type ShapeKind = "wavy" | "scallop" | "stamp" | "ticket" | "octagon" | "soft";

/** The outline of a cut-paper tile, as an SVG path for a w x h box. */
function shapePath(kind: ShapeKind, w: number, h: number): string {
  const f = (n: number) => n.toFixed(1);
  if (kind === "octagon") {
    const c = Math.min(w, h) * 0.14;
    return `M${c},0 H${w - c} L${w},${c} V${h - c} L${w - c},${h} H${c} L0,${h - c} V${c} Z`;
  }
  if (kind === "soft") {
    const r = Math.min(w, h) * 0.12;
    return `M${r},0 H${w - r} Q${w},0 ${w},${r} V${h - r} Q${w},${h} ${w - r},${h} H${r} Q0,${h} 0,${h - r} V${r} Q0,0 ${r},0 Z`;
  }
  if (kind === "wavy") {
    // sine waves along the top and bottom, soft corners at the sides
    const amp = 11;
    const waves = Math.max(3, Math.round(w / 120));
    const steps = waves * 16;
    let d = "";
    for (let i = 0; i <= steps; i++) {
      const x = (w * i) / steps;
      const y = amp + amp * Math.sin((i / steps) * waves * Math.PI * 2);
      d += `${i === 0 ? "M" : "L"}${f(x)},${f(y)} `;
    }
    for (let i = steps; i >= 0; i--) {
      const x = (w * i) / steps;
      const y = h - amp + amp * Math.sin((i / steps) * waves * Math.PI * 2 + Math.PI);
      d += `L${f(x)},${f(y)} `;
    }
    return d + "Z";
  }
  if (kind === "scallop" || kind === "stamp") {
    // half circles along every edge: bumps out for a scallop, bites in for a stamp
    const out = kind === "scallop";
    const target = out ? 58 : 30;
    const nx = Math.max(3, Math.round(w / target));
    const ny = Math.max(3, Math.round(h / target));
    const rx = w / nx / 2;
    const ry = h / ny / 2;
    const sweep = out ? 1 : 0;
    const inset = out ? Math.max(rx, ry) : 0;
    const W = w - inset * 2;
    const H = h - inset * 2;
    const ax = W / nx / 2;
    const ay = H / ny / 2;
    let d = `M${f(inset)},${f(inset)} `;
    for (let i = 0; i < nx; i++) d += `a${f(ax)},${f(ax)} 0 0 ${sweep} ${f(ax * 2)},0 `;
    for (let i = 0; i < ny; i++) d += `a${f(ay)},${f(ay)} 0 0 ${sweep} 0,${f(ay * 2)} `;
    for (let i = 0; i < nx; i++) d += `a${f(ax)},${f(ax)} 0 0 ${sweep} ${f(-ax * 2)},0 `;
    for (let i = 0; i < ny; i++) d += `a${f(ay)},${f(ay)} 0 0 ${sweep} 0,${f(-ay * 2)} `;
    return d + "Z";
  }
  // ticket: rounded corners with a bite out of each side
  const r = 26;
  const bite = 30;
  const m = h / 2;
  return (
    `M${r},0 H${w - r} Q${w},0 ${w},${r} V${m - bite} a${bite},${bite} 0 0 0 0,${bite * 2} V${h - r} ` +
    `Q${w},${h} ${w - r},${h} H${r} Q0,${h} 0,${h - r} V${m + bite} a${bite},${bite} 0 0 0 0,${-bite * 2} V${r} Q0,0 ${r},0 Z`
  );
}

/** A cut-paper tile. Children are centred on it. */
export function Shape({
  kind,
  width,
  height,
  fill,
  rotate = 0,
  style,
  children,
}: {
  kind: ShapeKind;
  width: number;
  height: number;
  fill: string;
  rotate?: number;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <div
      className="uw-shape"
      style={{ width, height, transform: rotate ? `rotate(${rotate}deg)` : undefined, ...style }}
    >
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <path d={shapePath(kind, width, height)} fill={fill} />
      </svg>
      <div className="uw-shape-body">{children}</div>
    </div>
  );
}

const STAND_INS = ["heron", "red-fox", "kingfisher", "otter", "frog", "salmon", "red-squirrel", "dragonfly", "loon", "beaver"];

/**
 * What goes where a profile picture would, when there is none: one of the halftone animals,
 * changing every few seconds. Which one comes first depends on the name.
 */
export function StandIn({ username }: { username: string }) {
  const first = Array.from(username).reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % STAND_INS.length;
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setTurn((n) => n + 1), 3200);
    return () => window.clearInterval(timer);
  }, []);
  const now = (first + turn) % STAND_INS.length;
  return (
    <div className="uw-standin">
      {[now, (now + STAND_INS.length - 1) % STAND_INS.length].map((n, layer) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={STAND_INS[n]} src={`/stamps/${STAND_INS[n]}-light.webp`} alt="" draggable={false} data-leaving={layer === 1 || undefined} />
      ))}
    </div>
  );
}
