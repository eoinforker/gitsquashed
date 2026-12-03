import type { Stats } from "@/lib/stats";

export const LAYOUTS = ["finale", "melt", "torn", "tiles", "ribbon", "deadpan"] as const;
export type Layout = (typeof LAYOUTS)[number];

export const THEMES = ["violet", "pink", "lime", "sky", "sun"] as const;
export type Theme = (typeof THEMES)[number];

/** The card is always drawn at this size and scaled down on screen, so the saved image is sharp. */
export const CARD_W = 1080;
export const CARD_H = 1350;

export interface LayoutProps {
  stats: Stats;
  username: string;
  theme: Theme;
  /** Where the avatar comes from. Leave out to show the first letter of the name. */
  avatarUrl?: string;
}
