import Head from "next/head";
import { useRouter } from "next/router";
import { useMemo, useState } from "react";
import CardStage from "@/components/collect/CardStage";
import { INKS } from "@/components/card/layouts/Melt";
import LiveField from "@/components/story/LiveField";
import { BRAND, BRAND_PREFIX, BRAND_WORD, TAGLINE } from "@/lib/brand";
import { demoStats } from "@/lib/demo";

export default function Home() {
  const router = useRouter();
  const thisYear = new Date().getUTCFullYear();
  const [input, setInput] = useState("");
  const [year, setYear] = useState(thisYear);
  const demo = useMemo(() => demoStats(thisYear), [thisYear]);
  const inks = useMemo(() => INKS.violet.slice(0, 3), []);
  const years = Array.from({ length: 6 }, (_, i) => thisYear - i);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const username = input.trim().replace(/^@/, "");
    if (!username) return;
    router.push(year === thisYear ? `/${username}` : `/${username}?year=${year}`);
  };

  return (
    <>
      <Head>
        <title>{`${BRAND} · ${TAGLINE}`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#151419" />
        <meta name="description" content="Your year on GitHub as a short story and a card worth posting. No sign-in." />
        <meta property="og:title" content={`${BRAND} · ${TAGLINE}`} />
        <meta property="og:description" content="Type a GitHub username. Get your year as a short story and a card worth posting." />
        <meta property="og:image" content="/og.jpg" />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>
      <main className="pg">
        <div className="pg-bar">
          <span className="pg-mark">
            <span>{BRAND_PREFIX}</span>
            {BRAND_WORD}
            <i>.</i>
          </span>
          <a className="pg-link" href="https://github.com/eoinforker/gitsquashed">
            source
          </a>
        </div>

        <div className="pg-split">
          <div>
            <div className="pg-kicker">your year on github</div>
            <p className="pg-say">
              Type a username. Watch the year play back, find out your <em>unofficial job title</em>, and leave with a
              card worth posting.
            </p>

            <form className="pg-form" onSubmit={submit}>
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
              <select className="pg-select" value={year} onChange={(e) => setYear(parseInt(e.target.value, 10))} aria-label="Year">
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <button className="pg-btn" type="submit">
                squash it
              </button>
            </form>

            <div className="pg-notes">
              <span>no sign-in</span>
              <span>public activity only</span>
              <span>about a minute, start to finish</span>
            </div>
          </div>

          <div className="pg-show" data-theme="violet">
            <LiveField kind="tunnel" inks={inks} stats={demo} />
            <div className="pg-show-card">
              <CardStage stats={demo} username="ada" theme="violet" />
            </div>
            <div className="pg-show-note">an example, with made-up numbers</div>
          </div>
        </div>

        <footer className="pg-foot">
          <span>made in oxford</span>
          <span>not affiliated with github</span>
        </footer>
      </main>
    </>
  );
}
