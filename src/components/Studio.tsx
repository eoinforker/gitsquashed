import { useEffect, useRef, useState } from "react";
import Card, { CARD_H, CARD_W, LAYOUTS, Layout, THEMES, Theme } from "@/components/Card";
import { Grain, Wordmark } from "@/components/card/parts";
import { BRAND } from "@/lib/brand";
import { downloadBlob, elementToPng } from "@/lib/exportImage";
import type { Stats } from "@/lib/stats";

export const SWATCH: Record<Theme, string> = {
  violet: "#7a5cfa",
  pink: "#ff8fbe",
  lime: "#cfe544",
  sky: "#5b9bf0",
  sun: "#ffb627",
};

/** The sizes a card can be saved at. Every one is 1080 wide. */
const FORMATS = {
  story: { label: "story 9:16", height: 1920 },
  post: { label: "post 4:5", height: CARD_H },
  square: { label: "square 1:1", height: 1080 },
} as const;
type Format = keyof typeof FORMATS;

interface Props {
  stats: Stats;
  username: string;
  avatarUrl?: string;
  theme: Theme;
  onTheme: (theme: Theme) => void;
  /** Shown under the card, for example to say the numbers are made up. */
  caption?: string;
}

/** The card with its controls: layout, colour, size, and share. */
export default function Studio({ stats, username, avatarUrl, theme, onTheme, caption }: Props) {
  const [layout, setLayout] = useState<Layout>("finale");
  const [format, setFormat] = useState<Format>("story");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  // Scale the full-size card down to the width of its frame.
  const frame = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  // The site's address is only known in the browser.
  const [host, setHost] = useState("");
  useEffect(() => setHost(window.location.host), []);
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / CARD_W);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const flash = (text: string) => {
    setNote(text);
    setTimeout(() => setNote(""), 2200);
  };

  const height = FORMATS[format].height;
  const filename = `${BRAND.toLowerCase()}-${username}-${stats.year}${format === "post" ? "" : `-${format}`}.png`;
  const link = () => `${window.location.origin}/${username}`;

  const makeImage = () => elementToPng(card.current!, CARD_W, height);

  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await work();
    } catch (err: any) {
      if (err?.name !== "AbortError") flash("that didn't work. try save instead.");
    } finally {
      setBusy(false);
    }
  };

  const share = () =>
    run(async () => {
      const blob = await makeImage();
      const file = new File([blob], filename, { type: "image/png" });
      const text = `my ${stats.year}, squashed.`;
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text, url: link() });
      } else {
        downloadBlob(blob, filename);
        flash("saved. your browser can't share images directly.");
      }
    });

  const save = () =>
    run(async () => {
      downloadBlob(await makeImage(), filename);
    });

  const copyImage = () =>
    run(async () => {
      const blob = await makeImage();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      flash("image copied.");
    });

  const copyLink = () =>
    run(async () => {
      await navigator.clipboard.writeText(link());
      flash("link copied.");
    });

  const cardProps = { stats, username, layout, theme, avatarUrl };

  return (
    <div className="st">
      <div className="st-stage" data-format={format}>
        <div className="st-frame" ref={frame} style={{ aspectRatio: `${CARD_W} / ${height}` }}>
          <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
            {format === "post" ? (
              <Card ref={card} {...cardProps} />
            ) : (
              <div
                ref={card}
                className={`uw-card st-mat st-mat-${format}`}
                data-theme={theme}
                style={{ width: CARD_W, height }}
              >
                {format === "story" && (
                  <div className="st-story-top">
                    <Wordmark size={64} />
                    <span>{stats.year}</span>
                  </div>
                )}
                <div className="st-mat-card">
                  <Card {...cardProps} />
                </div>
                {format === "story" && (
                  <div className="st-story-foot">{host ? `see yours at ${host}` : ""}</div>
                )}
                <Grain dark />
              </div>
            )}
          </div>
        </div>
        {caption && <div className="st-caption">{caption}</div>}
      </div>

      <div className="st-controls">
        <div className="st-label">layout</div>
        <div className="st-seg">
          {LAYOUTS.map((l) => (
            <button key={l} type="button" aria-pressed={l === layout} onClick={() => setLayout(l)}>
              {l}
            </button>
          ))}
        </div>

        <div className="st-label">colour</div>
        <div className="st-swatches">
          {THEMES.map((t) => (
            <button
              key={t}
              type="button"
              className="st-swatch"
              style={{ background: SWATCH[t] }}
              aria-label={t}
              aria-pressed={t === theme}
              onClick={() => onTheme(t)}
            />
          ))}
        </div>

        <div className="st-label">size</div>
        <div className="st-seg">
          {(Object.keys(FORMATS) as Format[]).map((f) => (
            <button key={f} type="button" aria-pressed={f === format} onClick={() => setFormat(f)}>
              {FORMATS[f].label}
            </button>
          ))}
        </div>

        <div className="st-actions">
          <button className="pg-btn" type="button" onClick={share} disabled={busy}>
            {busy ? "working" : "share"}
          </button>
          <button className="pg-btn pg-btn-quiet" type="button" onClick={save} disabled={busy}>
            save
          </button>
          <button className="pg-btn pg-btn-quiet" type="button" onClick={copyImage} disabled={busy}>
            copy
          </button>
          <button className="pg-btn pg-btn-quiet" type="button" onClick={copyLink} disabled={busy}>
            link
          </button>
        </div>
        <div className="st-note" role="status">
          {note}
        </div>
      </div>

    </div>
  );
}
