import Head from "next/head";
import { useRouter } from "next/router";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import CardStage from "@/components/collect/CardStage";
import { RepoStamp } from "@/components/card/Stamp";
import { BRAND, BRAND_PREFIX, BRAND_WORD, TAGLINE, YEAR } from "@/lib/brand";
import { demoStats } from "@/lib/demo";
import type { Stats } from "@/lib/stats";

/** Made-up repositories for the stamp shelf, named to show the range of pictures. */
const SHELF = [
  "orbit", "paper-boat", "fox-den", "dotfiles", "moonbase", "api-gateway", "night-heron", "chat-bot", "pizza-tracker",
  "butterfly-effect", "weather-cli", "frog", "camera-roll", "music-box", "lighthouse", "key-vault", "rainbow-tables",
  "salmon-run", "rocket-notes", "tiny-robot", "void", "lotus", "train-times", "otter-space",
].map((name, i) => ({
  name,
  owner: "yourname",
  commits: 12 + ((i * 97 + 31) % 480),
  language: null,
  weeks: Array.from({ length: 53 }, (_, w) => Math.max(0, Math.round(9 * Math.exp(-Math.pow((w - ((i * 11) % 50)) / (4 + (i % 5)), 2)) + ((w * (i + 2)) % 7 === 0 ? 2 : 0)))),
}));

/** Where to find the person who made this. Glyphs from Phosphor Icons. */
const SOCIALS: { brand: string; label: string; href: string; paths: string[] }[] = [
  { brand: "github", label: "The source on GitHub", href: "https://github.com/eoinforker/gitsquashed", paths: ["M208.31,75.68A59.78,59.78,0,0,0,202.93,28,8,8,0,0,0,196,24a59.75,59.75,0,0,0-48,24H124A59.75,59.75,0,0,0,76,24a8,8,0,0,0-6.93,4,59.78,59.78,0,0,0-5.38,47.68A58.14,58.14,0,0,0,56,104v8a56.06,56.06,0,0,0,48.44,55.47A39.8,39.8,0,0,0,96,192v8H72a24,24,0,0,1-24-24A40,40,0,0,0,8,136a8,8,0,0,0,0,16,24,24,0,0,1,24,24,40,40,0,0,0,40,40H96v16a8,8,0,0,0,16,0V192a24,24,0,0,1,48,0v40a8,8,0,0,0,16,0V192a39.8,39.8,0,0,0-8.44-24.53A56.06,56.06,0,0,0,216,112v-8A58.14,58.14,0,0,0,208.31,75.68ZM200,112a40,40,0,0,1-40,40H112a40,40,0,0,1-40-40v-8a41.74,41.74,0,0,1,6.9-22.48A8,8,0,0,0,80,73.83a43.81,43.81,0,0,1,.79-33.58,43.88,43.88,0,0,1,32.32,20.06A8,8,0,0,0,119.82,64h32.35a8,8,0,0,0,6.74-3.69,43.87,43.87,0,0,1,32.32-20.06A43.81,43.81,0,0,1,192,73.83a8.09,8.09,0,0,0,1,7.65A41.72,41.72,0,0,1,200,104Z"] },
  { brand: "x", label: "Eoin on X", href: "https://x.com/eoinfr", paths: ["M214.75,211.71l-62.6-98.38,61.77-67.95a8,8,0,0,0-11.84-10.76L143.24,99.34,102.75,35.71A8,8,0,0,0,96,32H48a8,8,0,0,0-6.75,12.3l62.6,98.37-61.77,68a8,8,0,1,0,11.84,10.76l58.84-64.72,40.49,63.63A8,8,0,0,0,160,224h48a8,8,0,0,0,6.75-12.29ZM164.39,208,62.57,48h29L193.43,208Z"] },
  { brand: "instagram", label: "Eoin on Instagram", href: "https://www.instagram.com/eoin.fr/", paths: ["M128,80a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160ZM176,24H80A56.06,56.06,0,0,0,24,80v96a56.06,56.06,0,0,0,56,56h96a56.06,56.06,0,0,0,56-56V80A56.06,56.06,0,0,0,176,24Zm40,152a40,40,0,0,1-40,40H80a40,40,0,0,1-40-40V80A40,40,0,0,1,80,40h96a40,40,0,0,1,40,40ZM192,76a12,12,0,1,1-12-12A12,12,0,0,1,192,76Z"] },
];

/** Well-known public profiles shown on the example card, one at a time. */
/** The questions people ask about this, answered in plain words. Also given to search and answer engines. */
const QUESTIONS: [question: string, answer: string][] = [
  [
    "What is gitsquashed?",
    "gitsquashed is a free GitHub Wrapped for 2026. Type a GitHub username and it turns that year's public contributions into a short story, an unofficial job title and a card you can save or post.",
  ],
  [
    "Is it free? Do I need to sign in?",
    "It is free, with no sign-in and no account. It only reads what is already public on a GitHub profile.",
  ],
  [
    "What does my year in review show?",
    "Total contributions, your longest streak, your biggest day, how many days you showed up, your top three languages, and a stamp for every repository you pushed to. You also get an unofficial job title worked out from how your year went.",
  ],
  [
    "Why is my number lower than on my GitHub profile?",
    "GitHub's profile page counts the last twelve months. gitsquashed counts the calendar year, from 1 January 2026 to today, so last December is left out.",
  ],
  [
    "Can I share it?",
    "Yes. The card, its back and the picture of your year each save as an image sized for a story, a post or a square, in five colours. You can also send anyone a link straight to their own year: gitsquashed.com/their-username.",
  ],
  [
    "Is this made by GitHub?",
    "No. gitsquashed is an independent side project by Eoin Forker and is not affiliated with GitHub.",
  ],
];

const SCHEMA = JSON.stringify([
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "gitsquashed",
    url: "https://gitsquashed.com/",
    description: "A free GitHub Wrapped for 2026: type a GitHub username and get the year as a short story, an unofficial job title and a card to save or post. No sign-in.",
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    browserRequirements: "A modern web browser",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    image: "https://gitsquashed.com/og-card.jpg",
    author: { "@type": "Person", name: "Eoin Forker", url: "https://github.com/eoinforker" },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: QUESTIONS.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
  },
]);

const FEATURED = ["torvalds", "sindresorhus", "mitchellh", "shadcn", "karpathy", "antirez"];

export default function Home() {
  const router = useRouter();
  const thisYear = YEAR;
  const [input, setInput] = useState("");
  const demo = useMemo(() => demoStats(thisYear), [thisYear]);
  const [fieldIn, setFieldIn] = useState(false);
  // The example card is a real public profile. Nothing is shown until its numbers and photo are
  // both in hand, so the card arrives once and whole. If that fails, a made-up one stands in.
  const [turn, setTurn] = useState(-1);
  const [real, setReal] = useState<{ username: string; stats: Stats } | null>(null);
  const [fallback, setFallback] = useState(false);
  useEffect(() => setTurn(Math.floor(Math.random() * FEATURED.length)), []);
  useEffect(() => {
    if (turn < 0) return;
    const username = FEATURED[turn % FEATURED.length];
    let live = true;
    // wait for the photo too, but not for long
    const photo = new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = img.onerror = () => resolve();
      img.src = `/api/avatar?username=${username}`;
      window.setTimeout(resolve, 700);
    });
    Promise.all([fetch(`/api/stats?username=${username}&year=${YEAR}`).then((response) => (response.ok ? response.json() : Promise.reject())), photo])
      .then(([stats]: [Stats, void]) => {
        if (!live) return;
        if (stats.calendarData?.length) setReal({ username, stats });
        else setFallback(true);
      })
      .catch(() => live && setFallback(true));
    return () => {
      live = false;
    };
  }, [turn]);


  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const username = input.trim().replace(/^@/, "");
    if (!username) return;
    router.push(`/${username}`);
  };

  return (
    <>
      <Head>
        <title>{`${BRAND} · GitHub Wrapped ${YEAR}: your year as a card`}</title>
        <link rel="canonical" href="https://gitsquashed.com/" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#151419" />
        <meta name="description" content={`gitsquashed is a free GitHub Wrapped for ${YEAR}. Type a GitHub username and get your year in review as a short story, an unofficial job title and a card worth posting. No sign-in.`} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SCHEMA }} />
        <meta property="og:title" content={`${BRAND} · your GitHub year, squashed`} />
        <meta property="og:url" content="https://gitsquashed.com/" />
        <meta property="og:description" content="Type a GitHub username. Get your year as a short story and a card worth posting." />
        <meta property="og:image" content="https://gitsquashed.com/og-card.jpg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:image" content="https://gitsquashed.com/og-card.jpg" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="gitsquashed" />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>
      <main className="hm">
        <nav className="hm-rail" aria-label="Elsewhere">
          {SOCIALS.map(({ brand, label, href, paths }) => (
            <a key={href} href={href} aria-label={label} title={label} data-brand={brand}>
              <svg viewBox="0 0 256 256" width="20" height="20" fill="currentColor" aria-hidden>
                {paths.map((d) => (
                  <path key={d.slice(0, 24)} d={d} />
                ))}
              </svg>
            </a>
          ))}
        </nav>
        <section className="hm-hero" id="top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="hm-field" src="/home/field.webp" alt="" fetchPriority="high" data-in={fieldIn || undefined} ref={(img) => { if (img?.complete) setFieldIn(true); }} onLoad={() => setFieldIn(true)} />
          <div className="hm-shade" />
          <div className="hm-wrap hm-hero-in">
            <div className="pg-bar">
              <span className="pg-mark">
                <span>{BRAND_PREFIX}</span>
                {BRAND_WORD}
                <i>.</i>
              </span>
            </div>

            <div className="hm-top">
              <div>
                <div className="pg-kicker">your year on github</div>
                <h1 className="hm-title">
                  {thisYear},<br />
                  squashed.
                </h1>
                <p className="hm-say">
                  Type a username. Watch the year play back, find out your <em>unofficial job title</em>, and leave with
                  a card worth posting.
                </p>

                <form className="hm-form" onSubmit={submit}>
                  <span className="pg-prefix">github.com/</span>
                  <input
                    className="pg-input"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="username"
                    aria-label="GitHub username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                  <button className="pg-btn" type="submit">
                    squash it
                  </button>
                </form>

                <div className="hm-notes">
                  <span>no sign-in</span>
                  <span>public activity only</span>
                  <span>about a minute</span>
                  <span>open source</span>
                </div>
              </div>

              <div className="hm-card" data-theme="violet">
                {real ? (
                  <CardStage key={real.username} stats={real.stats} username={real.username} avatarUrl={`/api/avatar?username=${real.username}`} theme="violet" reveal />
                ) : fallback ? (
                  <CardStage stats={demo} username="yourname" theme="violet" reveal />
                ) : (
                  <div className="hm-card-wait" />
                )}
                <div className="pg-show-note">
                  {real ? (
                    <>
                      <Link href={`/${real.username}`}>@{real.username}&rsquo;s real {real.stats.year}</Link>
                      <button type="button" onClick={() => setTurn((n) => n + 1)}>
                        show another
                      </button>
                    </>
                  ) : fallback ? (
                    "an example, with made-up numbers"
                  ) : (
                    "\u00a0"
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="hm-shelf">
          <div className="hm-wrap">
            <div className="pg-kicker">in the post</div>
            <h2 className="hm-head">A stamp for every repo.</h2>
            <p className="hm-sub">The picture comes from the name. The colours are that repo&rsquo;s own year.</p>
          </div>
          {[0, 1].map((line) => (
            <div key={line} className="hm-run" data-back={line === 1 || undefined}>
              <div className="hm-run-in">
                {[0, 1].map((copy) =>
                  SHELF.filter((_, i) => i % 2 === line).map((repo) => (
                    <RepoStamp key={copy + repo.name} repo={repo} year={thisYear} size={168} row={SHELF} live={false} still />
                  ))
                )}
              </div>
            </div>
          ))}
        </section>

        <section className="hm-wrap">
          <div className="hm-open">
            <div className="hm-tile hm-tile-year">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="hm-year" src="/home/year.webp" alt="The year card: a contribution calendar painted as ribbons, with the totals below" loading="lazy" />
              <h2 className="hm-head">The whole year, as one picture.</h2>
              <p className="hm-sub">Your calendar painted as ribbons, with the numbers that mattered underneath.</p>
            </div>
            <div className="hm-tile">
              <div className="hm-chips">
                <span>next.js</span>
                <span>cloudflare workers</span>
                <span>github graphql</span>
                <span>webgl</span>
              </div>
              <h2 className="hm-head">Open source. Take it apart.</h2>
              <p className="hm-sub">MIT licensed. It reads public activity only, and never asks you to sign in.</p>
              <a className="pg-btn hm-read" href="https://github.com/eoinforker/gitsquashed">
                read the code
              </a>
            </div>
          </div>
        </section>

        <section className="hm-wrap hm-asked">
          <h2 className="hm-head">Asked, answered.</h2>
          <dl className="hm-qa">
            {QUESTIONS.map(([question, answer]) => (
              <div key={question}>
                <dt>{question}</dt>
                <dd>{answer}</dd>
              </div>
            ))}
          </dl>
        </section>

        <footer className="hm-foot">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="hm-foot-field" src="/home/field.webp" alt="" loading="lazy" />
          <div className="hm-foot-shade" />
          <div className="hm-wrap hm-foot-in">
            <div className="hm-foot-about">
              <span className="pg-mark">
                <span>{BRAND_PREFIX}</span>
                {BRAND_WORD}
                <i>.</i>
              </span>
              <p>Your year on GitHub, played back and pressed into a card.</p>
            </div>
            <div className="hm-foot-col">
              <b>Here</b>
              <a href="#top">Squash a username</a>
              <Link href="/guides/github-wrapped-2026">How it counts</Link>
              <a href="https://github.com/eoinforker/gitsquashed">Read the code</a>
              <a href="https://github.com/eoinforker/gitsquashed/blob/main/LICENSE">MIT licence</a>
            </div>
            <div className="hm-foot-col">
              <b>Say hello</b>
              <a href="https://x.com/eoinfr">X</a>
              <a href="https://www.instagram.com/eoin.fr/">Instagram</a>
              <a href="https://github.com/eoinforker">GitHub</a>
            </div>
          </div>
          <div className="hm-wrap hm-foot-end">
            <span>© {thisYear} {BRAND}</span>
            <span>Not affiliated with GitHub.</span>
          </div>
        </footer>
      </main>
    </>
  );
}
