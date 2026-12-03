import { useEffect, useState } from "react";
import ContributorCard, { COLLECT_H, COLLECT_W } from "@/components/collect/ContributorCard";
import { Grain, Wordmark } from "../parts";
import { FORMATS, LayoutProps } from "../types";
import { paintYear } from "./Melt";
import s from "./Collect.module.css";

/** How big the card sits in each size, and how far from the top. */
const PLACE = {
  story: { scale: 1.2, top: 300 },
  post: { scale: 1.08, top: 96 },
  square: { scale: 0.9, top: 86 },
};

/** The contributor card, front or back, on the year's ribbons, ready to post. */
export default function Collect({ format = "post", side = "front", ...card }: LayoutProps & { side?: "front" | "back" }) {
  const height = FORMATS[format].height;
  const [field, setField] = useState("");
  useEffect(
    () => setField(paintYear(card.stats, card.theme, 1080, height, 9, 1)),
    [card.stats, card.theme, height]
  );
  const { scale, top } = PLACE[format];
  return (
    <div className={s.root} data-format={format}>
      {field && <img className={s.field} src={field} alt="" />}
      <div className={s.shade} />
      <div
        className={s.card}
        data-float
        style={{
          left: (1080 - COLLECT_W * scale) / 2,
          top,
          width: COLLECT_W * scale,
          height: COLLECT_H * scale,
        }}
      >
        <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
          <ContributorCard {...card} side={side} live />
        </div>
      </div>
      {format !== "square" && (
        <footer className={s.foot}>
          <Wordmark size={format === "story" ? 60 : 50} />
          <span>
            @{card.username} · {card.stats.year}
          </span>
        </footer>
      )}
      <Grain dark />
    </div>
  );
}

/** The back of the card: the day grid, the numbers and the stamps. */
export function CollectBack(props: LayoutProps) {
  return <Collect {...props} side="back" />;
}
