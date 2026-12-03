import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Story from "@/components/story/Story";
import { demoStats } from "@/lib/demo";
import { THEMES, Theme } from "@/components/card/types";
import type { Stats } from "@/lib/stats";

/**
 * The story on its own. ?theme=pink picks a colour, ?slide=3 opens on a slide,
 * ?cal=ribbons swaps the calendar slide, ?user=name loads a real profile.
 */
export default function Page() {
  const { query, isReady } = useRouter();
  const theme = (THEMES as readonly string[]).includes(String(query.theme))
    ? (query.theme as Theme)
    : "violet";
  const user = typeof query.user === "string" ? query.user : "";
  const [stats, setStats] = useState<Stats | null>(null);
  useEffect(() => {
    if (!isReady) return;
    if (!user) return setStats(demoStats());
    fetch(`/api/stats?username=${user}`)
      .then((r) => r.json())
      .then((d) => d.calendarData && setStats(d));
  }, [user, isReady]);
  // nothing shows until the right numbers are in hand
  if (!stats) return null;
  return (
    <Story
      stats={stats}
      username={user || "yourname"}
      avatarUrl={user ? `/api/avatar?username=${user}` : undefined}
      theme={theme}
      calendar={query.cal === "ribbons" ? "ribbons" : "days"}
      onDone={() => {}}
    />
  );
}
