import { track } from "@/lib/track";
import { useEffect, useRef, useState } from "react";
import Card, { CARD_W, FORMATS, Format, Layout, SHARE, THEMES, Theme } from "@/components/Card";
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

interface Props {
  stats: Stats;
  username: string;
  avatarUrl?: string;
  theme: Theme;
  onTheme: (theme: Theme) => void;
  /** Shown under the card, for example to say the numbers are made up. */
  caption?: string;
  /** The share design to open on. */
  design?: Layout;
  /** Told which design and size are showing, so the page can show the same thing large. */
  onView?: (layout: Layout, format: Format) => void;
}

/** The card with its controls: colour, size, and share. */
export default function Studio({ stats, username, avatarUrl, theme, onTheme, caption, design, onView }: Props) {
  const [layout, setLayout] = useState<Layout>(design ?? "collect");
  const [format, setFormat] = useState<Format>("story");
  useEffect(() => onView?.(layout, format), [layout, format, onView]);
  const [busy, setBusy] = useState(false);
  // The README badge has its own colour and look, apart from the card's.
  const [badgeTheme, setBadgeTheme] = useState<Theme>(theme);
  const [badgeLook, setBadgeLook] = useState<"ribbons" | "plain" | "back">("ribbons");
  const [note, setNote] = useState("");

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

  const flash = (text: string) => {
    setNote(text);
    setTimeout(() => setNote(""), 2200);
  };

  const height = FORMATS[format].height;
  const filename = `${BRAND.toLowerCase()}-${username}-${stats.year}-${layout}${format === "post" ? "" : `-${format}`}.png`;
  const link = () => `${window.location.origin}/${username}`;

  const what = `${layout}:${format}:${theme}`;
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
      track("share", username, stats.year, what);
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
      track("save", username, stats.year, what);
      downloadBlob(await makeImage(), filename);
    });

  const copyImage = () =>
    run(async () => {
      track("copy", username, stats.year, what);
      const blob = await makeImage();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      flash("image copied.");
    });

  const copyLink = () =>
    run(async () => {
      track("link", username, stats.year, what);
      await navigator.clipboard.writeText(link());
      flash("link copied.");
    });

  /** Where this person's README badge is drawn, in the colour they have picked. Every look is the same size. */
  const badge = `/api/badge?username=${username}${badgeTheme === "violet" ? "" : `&theme=${badgeTheme}`}${badgeLook === "plain" ? "&plain=1" : badgeLook === "back" ? "&side=back" : ""}`;

  /** The line of Markdown that puts this year's badge on a profile README. */
  const copyReadme = () =>
    run(async () => {
      track("link", username, stats.year, `readme:${badgeLook}:${badgeTheme}`);
      const line = `[![my ${stats.year} on gitsquashed](https://gitsquashed.com${badge})](https://gitsquashed.com/${username})`;
      await navigator.clipboard.writeText(line);
      flash("readme badge copied. paste it into your profile readme.");
    });

  const cardProps = { stats, username, layout, theme, avatarUrl, format };

  return (
    <div className="st">
      <div className="st-stage" data-format={format}>
        <div className="st-frame" ref={frame} style={{ aspectRatio: `${CARD_W} / ${height}` }}>
          <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
            <Card ref={card} {...cardProps} />
          </div>
        </div>
        {caption && <div className="st-caption">{caption}</div>}
      </div>

      <div className="st-controls">
        <div className="st-label">design</div>
        <div className="st-seg">
          {SHARE.map((d) => (
            <button key={d.layout} type="button" aria-pressed={d.layout === layout} onClick={() => setLayout(d.layout)}>
              {d.label}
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

        <div className="st-readme">
          <div className="st-readme-label">for your github profile</div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={badge} alt={`A badge of @${username}'s ${stats.year} for a profile README`} width={440} height={132} />
          <div className="st-seg">
            {(["ribbons", "plain", "back"] as const).map((look) => (
              <button key={look} type="button" aria-pressed={look === badgeLook} onClick={() => setBadgeLook(look)}>
                {look === "back" ? "the back" : look}
              </button>
            ))}
          </div>
          <div className="st-swatches">
            {THEMES.map((t) => (
              <button
                key={t}
                type="button"
                className="st-swatch"
                style={{ background: SWATCH[t] }}
                aria-label={`badge in ${t}`}
                aria-pressed={t === badgeTheme}
                onClick={() => setBadgeTheme(t)}
              />
            ))}
          </div>
          <button className="pg-btn pg-btn-quiet" type="button" onClick={copyReadme} disabled={busy}>
            copy readme badge
          </button>
        </div>
      </div>

    </div>
  );
}
