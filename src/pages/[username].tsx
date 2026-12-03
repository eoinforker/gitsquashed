import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import Studio from "@/components/Studio";
import CardStage from "@/components/collect/CardStage";
import TwinFinder from "@/components/TwinFinder";
import Story from "@/components/story/Story";
import type { Layout, Theme } from "@/components/Card";
import { BRAND, BRAND_PREFIX, BRAND_WORD } from "@/lib/brand";
import type { Stats } from "@/lib/stats";

const WAITING = [
  "reading the whole year",
  "counting the days you showed up",
  "finding the day nobody asks about",
  "checking what you call a streak",
  "deciding on your title",
];

type Phase = "loading" | "error" | "story" | "card";

export default function UserPage() {
  const router = useRouter();
  const username = typeof router.query.username === "string" ? router.query.username.replace(/^@/, "") : "";
  const year = typeof router.query.year === "string" ? router.query.year : "";

  const [phase, setPhase] = useState<Phase>("loading");
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  const [theme, setTheme] = useState<Theme>("violet");
  const [line, setLine] = useState(0);
  const [design, setDesign] = useState<Layout>("collect");

  useEffect(() => {
    if (!router.isReady || !username) return;
    let cancelled = false;
    setPhase("loading");
    const started = Date.now();
    (async () => {
      try {
        const query = `username=${encodeURIComponent(username)}${year ? `&year=${encodeURIComponent(year)}` : ""}`;
        const response = await fetch(`/api/stats?${query}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Couldn't load that profile.");
        // Let the loading lines land before the story starts.
        const wait = Math.max(0, 1600 - (Date.now() - started));
        await new Promise((resolve) => setTimeout(resolve, wait));
        if (cancelled) return;
        setStats(data);
        setPhase("story");
      } catch (err: any) {
        if (cancelled) return;
        setError(err.message || "Couldn't load that profile.");
        setPhase("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router.isReady, username, year]);

  useEffect(() => {
    if (phase !== "loading") return;
    const timer = setInterval(() => setLine((n) => (n + 1) % WAITING.length), 900);
    return () => clearInterval(timer);
  }, [phase]);

  const avatarUrl = username ? `/api/avatar?username=${encodeURIComponent(username)}` : undefined;
  const title = username ? `@${username}'s ${stats?.year ?? "year"}, squashed` : BRAND;

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content="See their year on GitHub, then squash your own." />
        <meta property="og:image" content="/og.jpg" />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>

      {phase === "story" && stats && (
        <Story
          stats={stats}
          username={username}
          theme={theme}
          avatarUrl={avatarUrl}
          onDone={(chosen) => {
            if (chosen) setDesign(chosen);
            setPhase("card");
          }}
        />
      )}

      <main className="pg">
        <div className="pg-bar">
          <Link href="/" className="pg-mark">
            <span>{BRAND_PREFIX}</span>
            {BRAND_WORD}
            <i>.</i>
          </Link>
          {phase === "card" && (
            <button type="button" className="pg-link" onClick={() => setPhase("story")}>
              replay the story
            </button>
          )}
        </div>

        {phase === "loading" && (
          <div className="pg-wait" role="status">
            <div className="pg-wait-name">@{username}</div>
            <div className="pg-wait-line">{WAITING[line]}</div>
          </div>
        )}

        {phase === "error" && (
          <div className="pg-wait">
            <div className="pg-wait-name">that didn&apos;t work.</div>
            <div className="pg-error">{error}</div>
            <Link href="/" className="pg-btn pg-btn-link">
              try another name
            </Link>
          </div>
        )}

        {phase === "card" && stats && (
          <>
            <div className="pg-hero pg-hero-small">
              <h1>
                @{username},
                <br />
                <span>squashed.</span>
              </h1>
            </div>
            <div className="pg-hero" data-theme={theme}>
              <CardStage stats={stats} username={username} avatarUrl={avatarUrl} theme={theme} reveal />
            </div>
            <Studio key={design} design={design} stats={stats} username={username} avatarUrl={avatarUrl} theme={theme} onTheme={setTheme} />
            <TwinFinder stats={stats} username={username} avatarUrl={avatarUrl} theme={theme} />
            <div className="pg-again">
              <Link href="/">squash someone else</Link>
            </div>
          </>
        )}
      </main>
    </>
  );
}
