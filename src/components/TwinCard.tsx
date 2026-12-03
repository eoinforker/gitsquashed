import { forwardRef } from "react";
import { Arch, Asterisk, Burst, Grain, Tape, Torn, Wordmark } from "@/components/card/parts";
import { CARD_H, CARD_W, Theme } from "@/components/card/types";
import { Stats, activeDays, fmt } from "@/lib/stats";
import { twin } from "@/lib/twin";

interface Person {
  username: string;
  stats: Stats;
  avatarUrl?: string;
}

/** A share card comparing two people's years. */
const TwinCard = forwardRef<HTMLDivElement, { a: Person; b: Person; theme: Theme }>(function TwinCard(
  { a, b, theme },
  ref
) {
  const result = twin(a.stats, b.stats);
  const rows: [string, string, string][] = [
    ["contributions", fmt(a.stats.totalCommits), fmt(b.stats.totalCommits)],
    ["longest streak", `${a.stats.longestStreak} days`, `${b.stats.longestStreak} days`],
    ["days showed up", String(activeDays(a.stats)), String(activeDays(b.stats))],
    ["busiest day", `${a.stats.mostActiveDay.name.toLowerCase()}s`, `${b.stats.mostActiveDay.name.toLowerCase()}s`],
  ];
  const names = `@${a.username} / @${b.username}`;
  return (
    <div ref={ref} className="uw-card tw" data-theme={theme} style={{ width: CARD_W, height: CARD_H }}>
      <Tape style={{ position: "absolute", left: 64, top: 70, fontSize: names.length > 30 ? 22 : 28 }}>
        {names}
      </Tape>

      <div className="tw-stamps">
        <Arch username={a.username} url={a.avatarUrl} size={200} />
        <Arch username={b.username} url={b.avatarUrl} size={200} />
      </div>

      <div className="tw-score uw-serif">
        {result.score}
        <small>%</small>
      </div>
      <div className="tw-label uw-serif">code twins</div>
      <Burst size={250} fill="var(--t-sun)" style={{ right: 56, top: 392, transform: "rotate(10deg)" }}>
        <span className="tw-burst uw-serif">{result.label}</span>
      </Burst>

      <Torn width={CARD_W} height={560} color="var(--accent)" seed={23} style={{ left: 0, bottom: 0 }}>
        <div className="tw-sheet">
          <div className="tw-verdict">
            <Asterisk size={38} />
            <span>{result.verdict}</span>
          </div>
          <div className="tw-rows">
            {rows.map(([label, left, right]) => (
              <div key={label} className="tw-row">
                <b>{left}</b>
                <span className="uw-type">{label}</span>
                <b>{right}</b>
              </div>
            ))}
          </div>
          <footer className="tw-foot">
            <Wordmark size={52} />
            <span className="uw-type">
              {result.shared.length ? `both speak ${result.shared.join(", ").toLowerCase()}` : `${a.stats.year}`}
            </span>
          </footer>
        </div>
      </Torn>
      <Grain />
    </div>
  );
});

export default TwinCard;
