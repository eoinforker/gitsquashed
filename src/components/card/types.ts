import type { Stats } from "@/lib/stats";

export const LAYOUTS = ["collect", "melt", "everyday", "sheet", "finale", "torn", "tiles", "ribbon", "deadpan"] as const;
export type Layout = (typeof LAYOUTS)[number];

export const THEMES = ["violet", "pink", "lime", "sky", "sun"] as const;
export type Theme = (typeof THEMES)[number];

/** The card is always drawn at this size and scaled down on screen, so the saved image is sharp. */
export const CARD_W = 1080;
export const CARD_H = 1350;

/** The sizes a card can be saved at. Every one is 1080 wide. */
export const FORMATS = {
  story: { label: "story 9:16", height: 1920 },
  post: { label: "post 4:5", height: CARD_H },
  square: { label: "square 1:1", height: 1080 },
} as const;
export type Format = keyof typeof FORMATS;

export interface LayoutProps {
  stats: Stats;
  username: string;
  theme: Theme;
  /** Where the avatar comes from. Leave out to show the first letter of the name. */
  avatarUrl?: string;
  /** The share designs draw themselves at every size; the older layouts are always post size. */
  format?: Format;
}

/** The designs offered for sharing, in the order they are shown. */
export const SHARE: { layout: Layout; label: string }[] = [
  { layout: "collect", label: "the card" },
  { layout: "melt", label: "the year" },
  { layout: "everyday", label: "every day" },
  { layout: "sheet", label: "stamps" },
];
