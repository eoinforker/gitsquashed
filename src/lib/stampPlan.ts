import type { PieceName } from "ascii.rest";
import type { Repo } from "@/lib/stats";
import WORDS from "@/lib/stampWords.json";

/** A small stable number from a name, so a repository always gets the same stamp. */
export function hash(text: string): number {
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
export const RIBBONS: number[][][] = [
  [[124, 92, 255], [255, 110, 200]],
  [[255, 180, 40], [255, 70, 70]],
  [[200, 235, 60], [40, 200, 150]],
  [[80, 140, 255], [110, 240, 230]],
  [[255, 110, 160], [255, 170, 70]],
  [[60, 210, 200], [150, 110, 255]],
];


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
export type Picture = { kind: "print" | "typed" | "icon"; name: string };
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

/**
 * Which picture and colourway each stamp in a row gets. No two in a row share either.
 * With `still`, the moving-type creatures are passed over, for places that cannot animate.
 */
export function plan(row: Repo[], still = false): { picture: Picture; tone: number; seed: number }[] {
  const used = new Set<string>();
  const start = row.length ? hash(row[0].owner) : 0;
  return row.map((repo, i) => {
    const seed = hash(`${repo.owner}/${repo.name}`);
    // a picture that suits the name if there is one, otherwise one of the prints
    const spare = CREATURES.map((_, n) => own(CREATURES[(seed + n) % CREATURES.length]));
    const picture = [...suited(repo, seed), ...spare].find((p) => !used.has(p.name) && !(still && p.kind === "typed"))!;
    used.add(picture.name);
    return { picture, tone: (start + i) % RIBBONS.length, seed };
  });
}
