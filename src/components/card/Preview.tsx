import { ComponentType, useMemo } from "react";
import { useRouter } from "next/router";
import { demoStats } from "@/lib/demo";
import { CARD_H, CARD_W, LayoutProps, THEMES, Theme } from "./types";

/**
 * One layout at full size with example numbers, for working on a design.
 * ?theme=pink picks a colour. ?stress=1 uses a long name and big numbers.
 */
export default function Preview({ Layout }: { Layout: ComponentType<LayoutProps> }) {
  const { query } = useRouter();
  const theme = (THEMES as readonly string[]).includes(String(query.theme))
    ? (query.theme as Theme)
    : "violet";
  const stress = query.stress === "1";
  const stats = useMemo(() => {
    const base = demoStats();
    if (!stress) return base;
    return {
      ...base,
      totalCommits: base.totalCommits * 9,
      longestStreak: 127,
      starsEarned: 48210,
      topLanguages: ["Jupyter Notebook", "Objective-C++", "TypeScript"],
      mostActiveDay: { name: "Wednesday", commits: 40 },
      mostActiveMonth: { name: "September", commits: 2400 },
      commitRank: "Top 0.5%-1%",
    };
  }, [stress]);
  return (
    <div style={{ background: "#888", padding: 0 }}>
      <div className="uw-card" data-theme={theme} style={{ width: CARD_W, height: CARD_H }}>
        <Layout
          stats={stats}
          username={stress ? "a-rather-long-username" : "yourname"}
          theme={theme}
        />
      </div>
    </div>
  );
}
