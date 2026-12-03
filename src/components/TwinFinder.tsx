import { useEffect, useRef, useState } from "react";
import TwinCard from "@/components/TwinCard";
import { CARD_H, CARD_W, Theme } from "@/components/card/types";
import { BRAND } from "@/lib/brand";
import { downloadBlob, elementToPng } from "@/lib/exportImage";
import type { Stats } from "@/lib/stats";

interface Props {
  stats: Stats;
  username: string;
  avatarUrl?: string;
  theme: Theme;
}

/** Compare your year with a friend's and get a card for the two of you. */
export default function TwinFinder({ stats, username, avatarUrl, theme }: Props) {
  const [input, setInput] = useState("");
  const [friend, setFriend] = useState<{ username: string; stats: Stats } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
  }, [friend]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = input.trim().replace(/^@/, "");
    if (!name) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/stats?username=${encodeURIComponent(name)}&year=${stats.year}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Couldn't load that profile.");
      setFriend({ username: name, stats: data });
    } catch (err: any) {
      setError(err.message || "Couldn't load that profile.");
    } finally {
      setLoading(false);
    }
  };

  const filename = friend ? `${BRAND.toLowerCase()}-${username}-vs-${friend.username}.png` : "";
  const image = () => elementToPng(card.current!, CARD_W, CARD_H);

  const share = async () => {
    const blob = await image();
    const file = new File([blob], filename, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: "we got squashed." });
      } catch {
        /* closed the share sheet */
      }
    } else {
      downloadBlob(blob, filename);
    }
  };

  return (
    <section className="tf">
      <h2>find your code twin.</h2>
      <p className="pg-lede">Add a friend, a rival or your manager. See how alike your years were.</p>
      <form className="pg-form" onSubmit={submit}>
        <input
          className="pg-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="their github username"
          aria-label="Their GitHub username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        <button className="pg-btn" type="submit" disabled={loading}>
          {loading ? "comparing" : "compare"}
        </button>
      </form>
      {error && <div className="pg-error">{error}</div>}

      {friend && (
        <div className="st">
          <div className="st-stage">
            <div className="st-frame" ref={frame}>
              <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
                <TwinCard
                  ref={card}
                  theme={theme}
                  a={{ username, stats, avatarUrl }}
                  b={{
                    username: friend.username,
                    stats: friend.stats,
                    avatarUrl: `/api/avatar?username=${encodeURIComponent(friend.username)}`,
                  }}
                />
              </div>
            </div>
          </div>
          <div className="st-controls">
            <div className="st-actions">
              <button className="pg-btn" type="button" onClick={share}>
                share
              </button>
              <button
                className="pg-btn pg-btn-quiet"
                type="button"
                onClick={async () => downloadBlob(await image(), filename)}
              >
                save
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
