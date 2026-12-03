import Head from "next/head";
import { useRouter } from "next/router";
import { useMemo, useState } from "react";
import Studio from "@/components/Studio";
import type { Theme } from "@/components/Card";
import { BRAND, BRAND_PREFIX, BRAND_WORD, TAGLINE } from "@/lib/brand";
import { demoStats } from "@/lib/demo";

export default function Home() {
  const router = useRouter();
  const thisYear = new Date().getUTCFullYear();
  const [input, setInput] = useState("");
  const [year, setYear] = useState(thisYear);
  const [theme, setTheme] = useState<Theme>("violet");
  const demo = useMemo(() => demoStats(thisYear), [thisYear]);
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
        <meta name="description" content="Your year on GitHub, squashed into one card. No sign-in." />
        <meta property="og:title" content={`${BRAND} · ${TAGLINE}`} />
        <meta property="og:description" content="Type a GitHub username. Get your year, squashed into one card." />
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
        </div>

        <div className="pg-hero">
          <h1>
            your year on github,
            <br />
            <span>squashed.</span>
          </h1>
          <p className="pg-lede">
            Type a username. Watch your year play back, find out your unofficial title, and leave
            with a card worth posting. No sign-in.
          </p>

          <form className="pg-form" onSubmit={submit}>
            <input
              className="pg-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="github username"
              aria-label="GitHub username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
            <select
              className="pg-select"
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value, 10))}
              aria-label="Year"
            >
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
        </div>

        <Studio
          stats={demo}
          username="ada"
          theme={theme}
          onTheme={setTheme}
          caption="an example, with made-up numbers"
        />
      </main>
    </>
  );
}
