import { useMemo } from "react";
import { useRouter } from "next/router";
import Story from "@/components/story/Story";
import { demoStats } from "@/lib/demo";
import { THEMES, Theme } from "@/components/card/types";

/** The story on its own with example numbers. ?theme=pink picks a colour, ?slide=3 opens on a slide. */
export default function Page() {
  const { query } = useRouter();
  const theme = (THEMES as readonly string[]).includes(String(query.theme))
    ? (query.theme as Theme)
    : "violet";
  const stats = useMemo(() => demoStats(), []);
  return <Story stats={stats} username="ada" theme={theme} onDone={() => {}} />;
}
