import Head from "next/head";
import { useEffect, useMemo, useRef, useState } from "react";
import { toBlob, toPng } from "html-to-image";
import Card, { CARD_H, CARD_W, LAYOUTS, Layout, THEMES, Theme } from "@/components/Card";
import { demoStats } from "@/lib/demo";
import type { Stats } from "@/lib/stats";
import { BRAND, BRAND_PREFIX, BRAND_WORD, TAGLINE } from "@/lib/brand";

const SWATCH: Record<Theme, string> = {
  violet: "#7a5cfa",
  pink: "#ff8fbe",
  lime: "#cfe544",
  sky: "#5b9bf0",
  sun: "#ffb627",
};

const DEMO_NAME = "ada";

export default function Home() {
  const thisYear = new Date().getUTCFullYear();
  const [input, setInput] = useState("");
  const [year, setYear] = useState(thisYear);
  const [result, setResult] = useState<{ username: string; stats: Stats } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [layout, setLayout] = useState<Layout>("finale");
  const [theme, setTheme] = useState<Theme>("violet");
  const [copied, setCopied] = useState(false);

  const demo = useMemo(() => demoStats(thisYear), [thisYear]);
  const shown = result ?? { username: DEMO_NAME, stats: demo };

  // Scale the full-size card down to the width of its frame.
  const frame = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / CARD_W);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const username = input.trim().replace(/^@/, "");
    if (!username) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `/api/stats?username=${encodeURIComponent(username)}&year=${year}`
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Couldn't load that profile.");
      setResult({ username, stats: data });
    } catch (err: any) {
      setError(err.message || "Couldn't load that profile.");
    } finally {
      setLoading(false);
    }
  };

  const exportOptions = {
    width: CARD_W,
    height: CARD_H,
    pixelRatio: 1,
    style: { transform: "none" },
  };

  /**
   * Shapes take their colours from the theme through fill="var(--...)" attributes, which
   * are lost when the card is copied for export. Swap in the real colours, export, then
   * put the variables back so the theme switcher keeps working.
   */
  const withRealColours = async <T,>(node: HTMLElement, run: () => Promise<T>): Promise<T> => {
    const swapped: [Element, string, string][] = [];
    node.querySelectorAll("svg, svg *").forEach((el) => {
      for (const attr of ["fill", "stroke", "stop-color", "flood-color"]) {
        const value = el.getAttribute(attr);
        if (value && value.includes("var(")) {
          const real = getComputedStyle(el).getPropertyValue(attr);
          if (real) {
            swapped.push([el, attr, value]);
            el.setAttribute(attr, real);
          }
        }
      }
    });
    try {
      return await run();
    } finally {
      swapped.forEach(([el, attr, value]) => el.setAttribute(attr, value));
    }
  };

  const save = async () => {
    const node = card.current;
    if (!node) return;
    const url = await withRealColours(node, () => toPng(node, exportOptions));
    const link = document.createElement("a");
    link.download = `${BRAND.toLowerCase()}-${shown.username}-${shown.stats.year}.png`;
    link.href = url;
    link.click();
  };

  const copy = async () => {
    const node = card.current;
    if (!node) return;
    const blob = await withRealColours(node, () => toBlob(node, exportOptions));
    if (!blob) return;
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const years = Array.from({ length: 6 }, (_, i) => thisYear - i);

  return (
    <>
      <Head>
        <title>{`${BRAND} · ${TAGLINE}`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Your year on GitHub, on one card." />
      </Head>
      <main className="pg">
        <div className="pg-bar">
          <span className="pg-mark">
            <span>{BRAND_PREFIX}</span>
            {BRAND_WORD}
            <i>.</i>
          </span>
        </div>

        <div className="pg-main">
          <div className="pg-intro">
            <h1>
              your year
              <br />
              <span>in code.</span>
            </h1>
            <p className="pg-lede">
              Type a GitHub username and get one card with the whole year on it. Pick a
              layout and a colour, then save it.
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
              <button className="pg-btn" type="submit" disabled={loading}>
                {loading ? "loading" : "unwrap"}
              </button>
            </form>
            {error && <div className="pg-error">{error}</div>}
          </div>

          <div className="pg-controls">
              <div className="pg-label">layout</div>
              <div className="pg-seg">
                {LAYOUTS.map((l) => (
                  <button key={l} type="button" aria-pressed={l === layout} onClick={() => setLayout(l)}>
                    {l}
                  </button>
                ))}
              </div>

              <div className="pg-label">colour</div>
              <div className="pg-swatches">
                {THEMES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className="pg-swatch"
                    style={{ background: SWATCH[t] }}
                    aria-label={t}
                    aria-pressed={t === theme}
                    onClick={() => setTheme(t)}
                  />
                ))}
              </div>

              <div className="pg-actions">
                <button className="pg-btn" type="button" onClick={save}>
                  save image
                </button>
                <button className="pg-btn pg-btn-quiet" type="button" onClick={copy}>
                  {copied ? "copied" : "copy"}
                </button>
              </div>
          </div>

          <div className="pg-stage">
            <div className="pg-frame" ref={frame}>
              <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
                <Card
                  ref={card}
                  stats={shown.stats}
                  username={shown.username}
                  layout={layout}
                  theme={theme}
                  avatarUrl={
                    result ? `/api/avatar?username=${encodeURIComponent(result.username)}` : undefined
                  }
                />
              </div>
            </div>
            <div className="pg-caption">
              {result ? `@${result.username} · ${result.stats.year}` : "example card, made-up numbers"}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
