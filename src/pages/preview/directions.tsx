import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { Arch, Asterisk, Burst, Grain, Tape, Torn, Wordmark } from "@/components/card/parts";
import { paintYear } from "@/components/card/layouts/Melt";
import { THEMES, Theme } from "@/components/card/types";
import { demoStats } from "@/lib/demo";
import { persona } from "@/lib/persona";
import { Stats, activeDays, bestDay, fmt, rankLabel } from "@/lib/stats";
import s from "./directions.module.css";

interface P {
  stats: Stats;
  username: string;
  theme: Theme;
  avatarUrl?: string;
}

const W = 1080;
const H = 1920;

/* ---------- A: melt ---------- */

function MeltNumber({ stats, username, theme, avatarUrl }: P) {
  const [field, setField] = useState("");
  useEffect(() => setField(paintYear(stats, theme, 540, 960, 9)), [stats, theme]);
  return (
    <div className={s.melt}>
      {field && <img className={s.fill} src={field} alt="" />}
      <div className={s.meltHole} />
      <div className={s.cornerStamp}>
        <Arch username={username} url={avatarUrl} size={150} />
      </div>
      <div className={s.meltCentre}>
        <span>this year you made</span>
        <b>{fmt(stats.totalCommits)}</b>
        <span>contributions. {rankLabel(stats.commitRank)}.</span>
      </div>
      <footer className={s.foot}>
        <Wordmark size={60} />
        <span>{stats.year}</span>
      </footer>
      <Grain dark />
    </div>
  );
}

function MeltFinal({ stats, username, theme, avatarUrl }: P) {
  const [field, setField] = useState("");
  useEffect(() => setField(paintYear(stats, theme, 540, 600, 0.94)), [stats, theme]);
  const who = persona(stats);
  return (
    <div className={s.melt}>
      {field && <img className={s.meltTop} src={field} alt="" />}
      <div className={s.meltStamp}>
        <Arch username={username} url={avatarUrl} size={560} />
      </div>
      <div className={s.meltFacts}>
        <div>
          <span>contributions</span>
          <b className={s.xl}>{fmt(stats.totalCommits)}</b>
        </div>
        <div>
          <span>unofficial title</span>
          <b>{who.title}</b>
        </div>
        <div>
          <span>longest streak</span>
          <b>{stats.longestStreak} days</b>
          <span>showed up {activeDays(stats)} days</span>
        </div>
        <div>
          <span>fluent in</span>
          {stats.topLanguages.slice(0, 3).map((l) => (
            <b key={l} className={s.lang}>
              {l}
            </b>
          ))}
        </div>
      </div>
      <footer className={s.foot}>
        <Wordmark size={60} />
        <span>
          @{username} · {stats.year}
        </span>
      </footer>
      <Grain dark />
    </div>
  );
}

/* ---------- B: paper ---------- */

function PaperNumber({ stats, username, avatarUrl }: P) {
  return (
    <div className={s.paper}>
      <Tape style={{ position: "absolute", left: 72, top: 150, fontSize: 30 }}>your year on github</Tape>
      <div className={s.cornerStamp}>
        <Arch username={username} url={avatarUrl} size={150} />
      </div>
      <div className={s.paperLead}>this year you made</div>
      <div className={`uw-serif ${s.paperHuge}`}>{fmt(stats.totalCommits)}</div>
      <div className={`uw-serif ${s.paperUnit}`}>contributions.</div>
      <Burst size={300} fill="var(--t-sun)" style={{ right: 60, top: 1010, transform: "rotate(10deg)" }}>
        <span className={`uw-serif ${s.burstText}`}>{rankLabel(stats.commitRank)}</span>
      </Burst>
      <Torn width={W} height={600} color="var(--accent)" seed={11} style={{ left: 0, bottom: 0 }}>
        <div className={s.paperSheet}>
          <div className={s.paperLine}>
            <Asterisk size={44} />
            <span>That is {Math.round(stats.totalCommits / Math.max(1, activeDays(stats)))} a day, on the days you turned up.</span>
          </div>
          <footer className={s.sheetFoot}>
            <Wordmark size={60} />
            <span className="uw-type">{stats.year}</span>
          </footer>
        </div>
      </Torn>
      <Grain />
    </div>
  );
}

function PaperFinal({ stats, username, avatarUrl }: P) {
  const who = persona(stats);
  const best = bestDay(stats);
  const rows: [string, string][] = [
    ["longest streak", `${stats.longestStreak} days`],
    ["days showed up", String(activeDays(stats))],
    ["biggest day", `${fmt(best.count)} on ${best.label}`],
    ["fluent in", stats.topLanguages.slice(0, 3).join(", ").toLowerCase() || "nothing yet"],
  ];
  return (
    <div className={s.paper}>
      <Tape style={{ position: "absolute", left: 72, top: 130, fontSize: 30 }}>
        @{username} / {stats.year}
      </Tape>
      <div className={s.paperStamp}>
        <Arch username={username} url={avatarUrl} size={430} />
      </div>
      <Burst size={380} fill="var(--t-sun)" style={{ right: 50, top: 300, transform: "rotate(9deg)" }}>
        <span className={`uw-serif ${s.burstText} ${s.burstTitle}`}>{who.title}</span>
      </Burst>
      <div className={`uw-serif ${s.paperHuge} ${s.paperHugeLow}`}>{fmt(stats.totalCommits)}</div>
      <div className={`uw-serif ${s.paperUnit} ${s.paperUnitLow}`}>contributions.</div>
      <Torn width={W} height={770} color="var(--accent)" seed={23} style={{ left: 0, bottom: 0 }}>
        <div className={s.paperSheet}>
          <div className={s.paperLine}>
            <Asterisk size={44} />
            <span>{who.verdict}</span>
          </div>
          <div className={s.rows}>
            {rows.map(([label, value]) => (
              <div key={label} className={s.row}>
                <span className="uw-type">{label}</span>
                <b>{value}</b>
              </div>
            ))}
          </div>
          <footer className={s.sheetFoot}>
            <Wordmark size={60} />
            <span className="uw-type">your year, squashed</span>
          </footer>
        </div>
      </Torn>
      <Grain />
    </div>
  );
}

/* ---------- C: every day ---------- */

/** One square per day of the year, in order, fifteen across. */
function Days({ stats, rows }: { stats: Stats; rows: number }) {
  const counts = stats.calendarData.map((d) => d.contributionCount);
  const sorted = counts.filter((c) => c > 0).sort((a, b) => a - b);
  const cut = (q: number) => sorted[Math.floor((sorted.length - 1) * q)] ?? 1;
  const top = Math.max(...counts, 1);
  const level = (c: number) => (c === 0 ? 0 : c === top ? 5 : c <= cut(0.25) ? 1 : c <= cut(0.5) ? 2 : c <= cut(0.8) ? 3 : 4);
  const cells = Array.from({ length: rows * 15 }, (_, i) => (i < counts.length ? level(counts[i]) : -1));
  return (
    <div className={s.days}>
      {cells.map((l, i) => (
        <i key={i} className={l < 0 ? s.dayPad : s["d" + l]} />
      ))}
    </div>
  );
}

function DaysNumber({ stats, username, avatarUrl }: P) {
  return (
    <div className={s.block}>
      <Days stats={stats} rows={27} />
      <div className={s.blockPanel}>
        <span>this year you made</span>
        <b>{fmt(stats.totalCommits)}</b>
        <span>contributions. every square is a day.</span>
      </div>
      <div className={s.cornerStamp}>
        <Arch username={username} url={avatarUrl} size={150} />
      </div>
      <footer className={`${s.foot} ${s.blockFoot}`}>
        <Wordmark size={60} />
        <span>{stats.year}</span>
      </footer>
      <Grain dark />
    </div>
  );
}

function DaysFinal({ stats, username, avatarUrl }: P) {
  const who = persona(stats);
  const best = bestDay(stats);
  return (
    <div className={s.block}>
      <Days stats={stats} rows={13} />
      <div className={s.blockStamp}>
        <Arch username={username} url={avatarUrl} size={400} />
      </div>
      <div className={s.blockBody}>
        <span className={s.blockKicker}>unofficial title</span>
        <b className={s.blockTitle}>{who.title}</b>
        <div className={s.chips}>
          <span>{fmt(stats.totalCommits)} contributions</span>
          <span>{stats.longestStreak}-day streak</span>
          <span>{activeDays(stats)} days showed up</span>
          <span>
            {fmt(best.count)} on {best.label}
          </span>
          {stats.topLanguages.slice(0, 3).map((l) => (
            <span key={l}>{l}</span>
          ))}
        </div>
      </div>
      <footer className={`${s.foot} ${s.blockFoot}`}>
        <Wordmark size={60} />
        <span>
          @{username} · {stats.year}
        </span>
      </footer>
      <Grain dark />
    </div>
  );
}

const FRAMES = [MeltNumber, MeltFinal, PaperNumber, PaperFinal, DaysNumber, DaysFinal];

export default function Page() {
  const { query } = useRouter();
  const theme = (THEMES as readonly string[]).includes(String(query.theme)) ? (query.theme as Theme) : "violet";
  const user = typeof query.user === "string" ? query.user : "";
  const [stats, setStats] = useState<Stats>(() => demoStats(new Date().getFullYear()));
  useEffect(() => {
    if (!user) return;
    fetch(`/api/stats?username=${user}`)
      .then((r) => r.json())
      .then((d) => d.calendarData && setStats(d));
  }, [user]);
  const props: P = {
    stats,
    username: user || "yourname",
    theme,
    avatarUrl: user ? `/api/avatar?username=${user}` : undefined,
  };
  return (
    <div style={{ display: "flex", gap: 40, padding: 40, background: "#888", width: "max-content" }}>
      {FRAMES.map((Frame, i) => (
        <div key={i} className="uw-card dir-frame" data-theme={theme} style={{ width: W, height: H, flex: "none" }}>
          <Frame {...props} />
        </div>
      ))}
    </div>
  );
}
