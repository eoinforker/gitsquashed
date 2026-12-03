import { PointerEvent, useEffect, useRef, useState } from "react";
import type { Theme } from "@/components/card/types";
import type { Stats } from "@/lib/stats";
import ContributorCard, { COLLECT_H, COLLECT_W } from "./ContributorCard";
import s from "./CardStage.module.css";

interface Props {
  stats: Stats;
  username: string;
  theme: Theme;
  avatarUrl?: string;
  /** Spin the card in when it first appears. */
  reveal?: boolean;
}

/** The card as an object: it leans towards the pointer (or the phone's tilt) and flips on tap. */
export default function CardStage({ reveal = false, ...card }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [flipped, setFlipped] = useState(false);
  const moved = useRef(false);
  // The spin-in plays once. After that the class comes off, so nothing can set it going again,
  // and until then the card ignores the pointer and the phone's tilt.
  const [arrived, setArrived] = useState(!reveal);
  const settled = useRef(!reveal);
  useEffect(() => {
    if (settled.current) return;
    const done = window.setTimeout(() => {
      settled.current = true;
      setArrived(true);
    }, 1550);
    return () => window.clearTimeout(done);
  }, []);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / COLLECT_W);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  /** Lean the card: x and y run from -1 to 1 across it. */
  const lean = (x: number, y: number) => {
    const el = tilt.current;
    if (!el) return;
    el.style.setProperty("--rx", `${(-y * 13).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(x * 16).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${((x + 1) * 50).toFixed(1)}%`);
    el.style.setProperty("--my", `${((y + 1) * 50).toFixed(1)}%`);
  };

  // On phones, follow the way the phone is held.
  useEffect(() => {
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null || !settled.current) return;
      tilt.current?.classList.add(s.live);
      lean(Math.max(-1, Math.min(1, e.gamma / 28)), Math.max(-1, Math.min(1, (e.beta - 45) / 28)));
    };
    window.addEventListener("deviceorientation", onTilt);
    return () => window.removeEventListener("deviceorientation", onTilt);
  }, []);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!settled.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    moved.current = true;
    tilt.current?.classList.add(s.live);
    lean(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1);
  };
  const onLeave = () => {
    tilt.current?.classList.remove(s.live);
    lean(0, 0);
  };

  return (
    <div className={s.stage}>
      <div
        ref={frame}
        className={s.frame}
        style={{ aspectRatio: `${COLLECT_W} / ${COLLECT_H}` }}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        onClick={() => setFlipped((f) => !f)}
        role="button"
        aria-label="Flip the card"
      >
        <div ref={tilt} className={`${s.tilt} ${arrived ? s.steady : s.reveal}`}>
          <div className={`${s.flip} ${flipped ? s.flipped : ""}`}>
            {(["front", "back"] as const).map((side) => (
              <div key={side} className={`${s.face} ${side === "back" ? s.faceBack : ""}`}>
                <div className="uw-card" data-theme={card.theme} style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: COLLECT_W, height: COLLECT_H, background: "none" }}>
                  <ContributorCard {...card} side={side} live={side === "back" && flipped} />
                </div>
                <div className={s.sheen} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={s.hint}>tap to flip</div>
    </div>
  );
}
