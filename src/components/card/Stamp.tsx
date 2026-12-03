import { useEffect, useId, useState } from "react";
import type { PieceName } from "ascii.rest";
import AsciiPiece from "@/components/AsciiPiece";
import type { Repo } from "@/lib/stats";
import WORDS from "@/lib/stampWords.json";

/** A small stable number from a name, so a repository always gets the same stamp. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Halftone animals, plants and pond finds, printed pale. Files of the same name live in /public/stamps. */
const PRINTS = [
  "heron", "kingfisher", "red-fox", "otter", "frog", "dragonfly", "salmon", "beaver", "loon", "mallard",
  "moorhen", "canada-goose", "red-squirrel", "water-vole", "family",
  "bulrush", "bog-cotton", "cherry-petal", "duckweed-drift", "feather", "first-frost", "first-snow", "frost-on-a-reed",
  "maple-leaf", "marsh-marigold", "meadowsweet", "mist", "moon-on-the-water", "new-year-lantern", "night-lily",
  "paper-boat", "rainbow", "shamrock", "shooting-star", "solstice-sun", "three-reeds", "turn-of-the-year",
  "water-lily-bud", "water-lily-open", "water-mint", "white-lotus", "willow-leaf", "yellow-iris",
];
/** Creatures drawn in moving type. Only the solid ones: outlines look thin beside the prints. */
const TYPED: PieceName[] = ["jellyfish", "starlings"];
const CREATURES = [...PRINTS, ...TYPED, ...TYPED];

/** Colourways for the ribbons behind the animal. */
const RIBBONS: number[][][] = [
  [[124, 92, 255], [255, 110, 200]],
  [[255, 180, 40], [255, 70, 70]],
  [[200, 235, 60], [40, 200, 150]],
  [[80, 140, 255], [110, 240, 230]],
  [[255, 110, 160], [255, 170, 70]],
  [[60, 210, 200], [150, 110, 255]],
];

const FONT = "'Diatype', 'Allo', sans-serif";
const DARK = "#0d0d11";
const PALE = "#f6f1e4";

/** The words that call up each print or moving-type creature. */
const CALLS: Record<string, string> = {
  heron: "heron crane stork", kingfisher: "kingfisher king fisher", "red-fox": "fox", otter: "otter", frog: "frog toad",
  dragonfly: "dragonfly dragon", salmon: "salmon fish trout", beaver: "beaver dam", loon: "loon", mallard: "mallard duck",
  moorhen: "moorhen hen", "canada-goose": "goose canada", "red-squirrel": "squirrel", "water-vole": "vole mouse",
  family: "swan cygnet family", bulrush: "reed bulrush rush", feather: "feather quill", "first-frost": "frost ice",
  "first-snow": "snow winter", "maple-leaf": "maple autumn", mist: "mist fog haze", "moon-on-the-water": "moon lunar night",
  "new-year-lantern": "lantern", "night-lily": "lily", "paper-boat": "boat paper ship sail", rainbow: "rainbow",
  shamrock: "shamrock clover luck lucky", "shooting-star": "comet meteor wish", "solstice-sun": "solstice sunset dusk",
  "turn-of-the-year": "sunrise dawn", "water-mint": "mint", "white-lotus": "lotus", "willow-leaf": "willow",
  "yellow-iris": "iris", "marsh-marigold": "marigold flower bloom", meadowsweet: "meadow", "cherry-petal": "cherry petal blossom",
  jellyfish: "jellyfish jelly", starlings: "starling starlings flock swarm murmur",
};
/** Words developers name things with, and the pictures that suit them. */
const NAMED: Record<string, string> = {
  void: "planet moon-stars", null: "planet", orb: "planet globe", orbe: "planet globe", orbit: "planet", space: "rocket planet",
  mod: "puzzle-piece wrench", mods: "puzzle-piece", fare: "ticket train", capital: "bank coins", squash: "git-merge hammer",
  squashed: "git-merge hammer", git: "git-branch", site: "browser globe", web: "browser globe", www: "globe", api: "plugs-connected",
  bot: "robot", cli: "terminal-window", term: "terminal-window", shell: "terminal-window", app: "device-mobile", docs: "book-open",
  blog: "pen-nib article", game: "game-controller", games: "game-controller", chat: "chats-circle", pay: "credit-card",
  shop: "storefront", store: "storefront", auth: "key fingerprint", login: "key", data: "database", sql: "database",
  model: "brain", llm: "brain sparkle", gpt: "brain", agent: "robot", test: "flask test-tube", tests: "flask", design: "palette",
  kit: "toolbox", tools: "toolbox", utils: "toolbox", lab: "flask", labs: "flask", config: "wrench", dotfiles: "wrench",
  notes: "notebook", music: "music-notes vinyl-record", audio: "waveform", video: "film-slate", photo: "camera", mail: "envelope",
  time: "clock", cron: "timer", money: "coins", alcove: "door", home: "house", server: "hard-drives", cloud: "cloud",
  deploy: "rocket-launch", build: "hammer", search: "magnifying-glass", map: "map-trifold", maps: "map-trifold", book: "book-open",
  code: "code", fast: "lightning", secure: "shield-check", crypto: "currency-btc", trade: "chart-line-up", trading: "chart-line-up",
};

const ICONS = WORDS as Record<string, string>;
type Picture = { kind: "print" | "typed" | "icon"; name: string };
const typedNames = new Set<string>(TYPED);
const own = (name: string): Picture => ({ kind: typedNames.has(name) ? "typed" : "print", name });

/** Every word that can call up a picture, with the pictures it calls and how strongly. */
let lookup: Map<string, { picture: Picture; weight: number }[]> | null = null;
function words() {
  if (lookup) return lookup;
  const map = new Map<string, { picture: Picture; weight: number }[]>();
  const add = (word: string, picture: Picture, weight: number) => {
    if (word.length < 3) return;
    map.set(word, [...(map.get(word) ?? []), { picture, weight }]);
  };
  for (const [name, call] of Object.entries(CALLS)) for (const word of call.split(" ")) add(word, own(name), 8);
  for (const [word, names] of Object.entries(NAMED))
    for (const name of names.split(" ")) if (name in ICONS) add(word, { kind: "icon", name }, 6);
  for (const [name, tags] of Object.entries(ICONS)) {
    const parts = name.split("-");
    // an icon called by its whole name beats one that only has the word in it
    for (const part of parts) add(part, { kind: "icon", name }, parts.length === 1 ? 5 : 3.5);
    for (const tag of tags.split(" ")) add(tag, { kind: "icon", name }, 2);
  }
  lookup = map;
  return map;
}

/** Pictures that suit a repository's name and description, best first. */
function suited(repo: Repo, seed: number): Picture[] {
  const map = words();
  const scores = new Map<string, { picture: Picture; score: number }>();
  const vote = (word: string, scale: number) => {
    for (const { picture, weight } of map.get(word) ?? []) {
      const key = `${picture.kind}:${picture.name}`;
      const score = weight * scale + (hash(key + seed) % 100) / 1000;
      if ((scores.get(key)?.score ?? 0) < score) scores.set(key, { picture, score });
    }
  };
  const split = (text: string) =>
    text
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((word) => word.length > 2);
  for (const token of split(repo.name)) {
    vote(token, 1);
    vote(token.replace(/s$/, ""), 0.95);
    // names run words together: look for a known word at either end
    for (let cut = 3; cut <= token.length - 3; cut++) {
      const head = token.slice(0, cut);
      const tail = token.slice(cut);
      if (head in NAMED || (head.length > 3 && map.has(head))) vote(head, 0.6 + head.length * 0.02);
      if (tail in NAMED || (tail.length > 3 && map.has(tail))) vote(tail, 0.6 + tail.length * 0.02);
    }
  }
  for (const token of split(repo.description ?? "")) if (token.length > 3) vote(token, 0.3);
  return Array.from(scores.values()).filter((entry) => entry.score >= 1).sort((x, y) => y.score - x.score).map((entry) => entry.picture);
}

/** Which picture and colourway each stamp in a row gets. No two in a row share either. */
function plan(row: Repo[]): { picture: Picture; tone: number; seed: number }[] {
  const used = new Set<string>();
  const start = row.length ? hash(row[0].owner) : 0;
  return row.map((repo, i) => {
    const seed = hash(`${repo.owner}/${repo.name}`);
    // a picture that suits the name if there is one, otherwise one of the prints
    const spare = CREATURES.map((_, n) => own(CREATURES[(seed + n) % CREATURES.length]));
    const picture = [...suited(repo, seed), ...spare].find((p) => !used.has(p.name))!;
    used.add(picture.name);
    return { picture, tone: (start + i) % RIBBONS.length, seed };
  });
}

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
