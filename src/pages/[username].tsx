import type { GetServerSideProps } from "next";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Studio from "@/components/Studio";
import CardStage from "@/components/collect/CardStage";
import LiveField from "@/components/story/LiveField";
import { INKS } from "@/components/card/layouts/Melt";
import Story from "@/components/story/Story";
import Card, { CARD_W, FORMATS } from "@/components/Card";
import type { Format, Layout, Theme } from "@/components/Card";
import { BRAND, BRAND_PREFIX, BRAND_WORD, YEAR } from "@/lib/brand";
import type { Stats } from "@/lib/stats";
import { track } from "@/lib/track";
import { persona } from "@/lib/persona";
import { fmt } from "@/lib/stats";

const WAITING = [
  "reading the whole year",
  "counting the days you showed up",
  "finding the day nobody asks about",
  "checking what you call a streak",
  "deciding on your title",
];

type Phase = "loading" | "error" | "story" | "card";

/** Shows a full-size card scaled down to fit the panel it is in. */
function Fit({ height, children }: { height: number; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / CARD_W);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} className="pg-fit" style={{ aspectRatio: `${CARD_W} / ${height}`, maxWidth: `calc(68vh * ${CARD_W} / ${height})` }}>
      <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>{children}</div>
    </div>
  );
}

/** What a pasted link says about this profile, when its year has been looked up before. */
interface Seen {
  title: string;
  total: number;
}

/**
 * Reads the last saved answer for this profile, if there is one, so that a link pasted into a
 * chat names the person's title and total. It never asks GitHub, so it cannot slow the page.
 */
export const getServerSideProps: GetServerSideProps<{ seen: Seen | null }> = async ({ params }) => {
  const name = String(params?.username ?? "").replace(/^@/, "").toLowerCase();
  let seen: Seen | null = null;
  if (/^[a-z0-9-]{1,39}$/.test(name)) {
    try {
      const { getCloudflareContext } = await import("@opennextjs/cloudflare");
      const { env } = getCloudflareContext();
      const db = (env as { DB?: { prepare: (sql: string) => { bind: (...values: unknown[]) => { first: <T>() => Promise<T | null> } } } }).DB;
      const row = await db?.prepare("SELECT body FROM snapshots WHERE username = ? AND year = ?").bind(name, YEAR).first<{ body: string }>();
      if (row?.body) {
        const saved = JSON.parse(row.body) as Stats;
        if (saved.calendarData?.length) seen = { title: persona(saved).title, total: saved.totalCommits };
      }
    } catch {
      // no database here, or nothing saved: the page carries its plain title
    }
  }
  return { props: { seen } };
};

export default function UserPage({ seen }: { seen: Seen | null }) {
  const router = useRouter();
  const username = typeof router.query.username === "string" ? router.query.username.replace(/^@/, "") : "";
  const year = String(YEAR);

  const [phase, setPhase] = useState<Phase>("loading");
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  const [theme, setTheme] = useState<Theme>("violet");
  const [line, setLine] = useState(0);
  const [design, setDesign] = useState<Layout>("collect");
  const inks = useMemo(() => INKS[theme].slice(0, 3), [theme]);
  const [view, setView] = useState<{ layout: Layout; format: Format }>({ layout: "collect", format: "story" });
  const onView = useCallback((layout: Layout, format: Format) => setView({ layout, format }), []);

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
        // With nothing public to show, a story of zeroes would only say the person did nothing.
        setPhase(data.totalCommits > 0 ? "story" : "card");
        // where the visitor came from, as a site name only, so it is clear which places send people
        let from = "";
        try {
          const tagged = new URLSearchParams(window.location.search).get("utm_source");
          const referrer = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : "";
          from = tagged || (referrer && referrer !== window.location.hostname ? referrer : "");
        } catch {
          /* no referrer to read */
        }
        track("squash", username, data.year, from ? `from ${from}`.slice(0, 60) : undefined);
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
  const title = username ? (seen ? `@${username} is ${YEAR}\u2019s ${seen.title}` : `@${username}\u2019s ${stats?.year ?? "year"}, squashed`) : BRAND;
  const blurb = seen
    ? `${fmt(seen.total)} contributions on GitHub in ${YEAR}, squashed into a card. See the year, then squash your own.`
    : "See their year on GitHub, then squash your own.";

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={username ? `@${username}\u2019s ${YEAR} on GitHub as a short story and a card: contributions, longest streak, top languages and an unofficial job title. Free, no sign-in.` : "Your year on GitHub, squashed into a card."} />
        {username && <link rel="canonical" href={`https://gitsquashed.com/${username}`} />}
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#151419" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={blurb} />
        <meta property="og:image" content="https://gitsquashed.com/og-card.jpg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:image" content="https://gitsquashed.com/og-card.jpg" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="gitsquashed" />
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
            // reached the last slide and picked a design, or left early
            track("story_done", username, stats.year, chosen ? "finished" : "skipped");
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
            <div className="pg-wait-kicker">squashing</div>
            <div className="pg-wait-name">{username ? `@${username}` : "\u00a0"}</div>
            <div className="pg-wait-line" key={line}>
              {WAITING[line]}
            </div>
            <div className="pg-wait-bar" />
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
            <div className="pg-split pg-enter">
              <div className="pg-show" data-theme={theme}>
                <LiveField kind="tunnel" inks={inks} stats={stats} />
                <div className="pg-show-card">
                  {view.layout === "collect" ? (
                    <CardStage stats={stats} username={username} avatarUrl={avatarUrl} theme={theme} reveal />
                  ) : (
                    <Fit height={FORMATS[view.format].height}>
                      <Card layout={view.layout} stats={stats} username={username} avatarUrl={avatarUrl} theme={theme} format={view.format} />
                    </Fit>
                  )}
                </div>
              </div>
              <div>
                <div className="pg-kicker">{stats.year} on github</div>
                <h1 className="pg-name">
                  @{username}, <span>squashed.</span>
                </h1>
                {stats.totalCommits === 0 && (
                  <p className="pg-quiet">
                    GitHub shared no public activity for @{username} in {stats.year}. That usually means the profile is set to private, or the work is in private repositories and GitHub is not
                    sharing the counts. In your GitHub profile settings, untick &ldquo;Make profile private and hide activity&rdquo;, or turn on &ldquo;Include private contributions on my
                    profile&rdquo;, then squash again.
                  </p>
                )}
                <Studio key={design} design={design} stats={stats} username={username} avatarUrl={avatarUrl} theme={theme} onTheme={setTheme} onView={onView} />
              </div>
            </div>
            <div className="pg-again">
              <Link href="/">squash someone else</Link>
            </div>
          </>
        )}
      </main>
    </>
  );
}
