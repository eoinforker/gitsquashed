import { CSSProperties, PointerEvent, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Stats } from "@/lib/stats";
import {
  activeDays,
  bestDay,
  fmt,
  heatColumns,
  longestGap,
  rankLabel,
  showUpRate,
} from "@/lib/stats";
import { persona } from "@/lib/persona";
import { CARD_H, CARD_W, Layout, SHARE, Theme } from "@/components/card/types";
import Card from "@/components/Card";
import { Arch, Burst, Grain, Wordmark } from "@/components/card/parts";
import CardStage from "@/components/collect/CardStage";
import { RepoStamp } from "@/components/card/Stamp";
import { INKS } from "@/components/card/layouts/Melt";
import { FieldKind, inkText } from "@/lib/fields";
import LiveField from "./LiveField";
import { HAS_TRACK, Soundtrack, TRACK } from "@/lib/music";
import { sfx } from "@/lib/sfx";
import s from "./Story.module.css";

export interface StoryProps {
  stats: Stats;
  username: string;
  theme: Theme;
  avatarUrl?: string;
  /** Called when the last slide finishes or the viewer skips. */
  onDone: (design?: Layout) => void;
  /** How the calendar slide draws the year: one square per day, or the usual ribbons. */
  calendar?: "days" | "ribbons";
}

const SLIDES = 9;
/** How long each slide plays, in ms. The last one waits for the viewer. */
const DURATIONS = [9000, 13500, 9000, 9500, 8000, 8000, 9000, 12000, Infinity];
/** A line that sets a slide up, alone on the dark, before the slide plays. */
const TEASES: (string | null)[] = [
  "this was your year on github.",
  "you were busy this year. we counted.",
  null,
  "one day got out of hand.",
  null,
  null,
  null,
  "all of that earns you a job title.",
  null,
];
const TEASE_MS = 1900;
/** What sits behind each slide. "year" is the ribbons painted from the calendar. */
const BACKDROPS: (FieldKind | "year" | "none" | null)[] = ["tunnel", "year", null, "rays", "months", "sweep", "none", "frame", "tunnel"];
/** Holding longer than this pauses instead of navigating. */
const HOLD_MS = 220;

/** Staggers an element's entrance. */
const at = (ms: number): CSSProperties => ({ ["--d" as string]: `${ms}ms` });

/** Font size, in stage units, that keeps `text` on one line inside `width` units. */
const fit = (text: string, width: number, max: number, perChar = 0.56) =>
  Math.min(max, width / Math.max(1, text.length * perChar));

/** Counts from 0 to `target` once, easing out. `done` flips when it lands. */
function useCountUp(target: number, ms: number, animate: boolean, delay: number) {
  const [value, setValue] = useState(animate ? 0 : target);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!animate) {
      setValue(target);
      return;
    }
    let frame = 0;
    let ticked = 0;
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      // fast at first, then each last step takes longer: the number is felt before it lands
      const eased = 1 - Math.pow(1 - t, 5);
      setValue(Math.round(target * eased));
      // ticks come quickly at first and thin out as the number slows
      if (t > 0 && t < 1 && target > 0 && now - ticked > 45 + t * 150) {
        ticked = now;
        sfx.tick(eased);
      }
      if (t < 1) frame = requestAnimationFrame(tick);
      else {
        if (target > 0) sfx.land();
        setDone(true);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // The delay is fixed when the slide mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, ms, animate]);
  return { value, done };
}

/** Parts sized in px, scaled with the stage. `w` and `h` are the size at a 480px stage. */
function Px({ w, h, className, style, children }: {
  w: number;
  h: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div
      className={`${s.px} ${className ?? ""}`}
      style={{ width: `calc(var(--u) * ${w / 4.8})`, height: `calc(var(--u) * ${h / 4.8})`, ...style }}
    >
      <div className={s.pxInner} style={{ width: w, height: h }}>
        {children}
      </div>
    </div>
  );
}

/** Text that arrives one character at a time. */
function Chars({ text, start, gap = 45 }: { text: string; start: number; gap?: number }) {
  return (
    <span aria-label={text}>
      {Array.from(text).map((ch, i) => (
        <span key={i} aria-hidden className={s.char} style={at(start + i * gap)}>
          {ch === " " ? "\u00a0" : ch}
        </span>
      ))}
    </span>
  );
}

interface SlideProps extends StoryProps {
  still: boolean;
  /** Extra delay, in ms, while the slide is still arriving. */
  shift: number;
}

function Intro({ stats, username, avatarUrl }: SlideProps) {
  return (
    <div className={`${s.body} ${s.center}`}>
      <div className={`${s.in} ${s.cap} ${s.introLabel}`} style={at(80)}>
        your year on github
      </div>
      <div className={`${s.flipIn} ${s.introStamp}`} style={at(200)}>
        <Px w={196} h={228}>
          <Arch username={username} url={avatarUrl} size={196} />
        </Px>
      </div>
      <div
        className={`${s.in} ${s.handle}`}
        style={{ ...at(520), fontSize: `calc(var(--u) * ${fit("@" + username, 84, 11, 0.52)})` }}
      >
        @{username}
      </div>
      <div className={`uw-serif ${s.introYear}`}>
        <Chars text={`${stats.year}.`} start={1000} gap={90} />
      </div>
      <div className={`${s.in} ${s.lead}`} style={at(1400)}>
        let&rsquo;s see what you did.
      </div>
      <div className={`${s.in} ${s.brand}`} style={at(1800)}>
        <Wordmark size={26} />
      </div>
    </div>
  );
}

function Total({ stats, still, shift }: SlideProps) {
  const { value, done } = useCountUp(stats.totalCommits, 3000, !still, 900 + shift);
  const final = fmt(stats.totalCommits);
  return (
    <div className={`${s.body} ${s.center}`}>
      <div className={`${s.in} ${s.lead}`} style={at(100)}>
        this year you made
      </div>
      <div
        className={`uw-serif ${s.land} ${s.huge} ${done ? s.settle : ""}`}
        style={{ ...at(900), fontSize: `calc(var(--u) * ${fit(final, 86, 40)})` }}
      >
        {fmt(value)}
      </div>
      <div className={`uw-serif ${s.in} ${s.unit}`} style={at(4000)}>
        contributions.
      </div>
      <div className={`${s.in} ${s.chipRow}`} style={at(4500)}>
        <span className={`${s.chip} ${s.chipSolid}`}>{rankLabel(stats.commitRank)}</span>
      </div>
    </div>
  );
}

/** The year as one square per day, in order, fifteen across, filling the screen. */
function EveryDay({ stats }: SlideProps) {
  const counts = stats.calendarData.map((d) => d.contributionCount);
  const sorted = counts.filter((c) => c > 0).sort((a, b) => a - b);
  const cut = (q: number) => sorted[Math.floor((sorted.length - 1) * q)] ?? 1;
  const top = Math.max(...counts, 1);
  const level = (c: number) =>
    c === 0 ? 0 : c === top ? 5 : c <= cut(0.25) ? 1 : c <= cut(0.5) ? 2 : c <= cut(0.8) ? 3 : 4;
  const active = activeDays(stats);
  const off = stats.calendarData.length - active;
  return (
    <>
      <div className={s.dayGrid} aria-hidden>
        {counts.map((c, i) => (
          <i key={i} className={`${s.grow} ${s["q" + level(c)]}`} style={at(250 + Math.floor(i / 15) * 55 + (i % 15) * 8)} />
        ))}
      </div>
      <div className={`${s.in} ${s.dayPanel}`} style={at(1900)}>
        <div className={s.lead}>every square is a day. you showed up for</div>
        <div className={`uw-serif ${s.big}`}>
          {active} <span>days</span>
        </div>
        <div className={s.line}>
          that&rsquo;s {showUpRate(stats)}% of the year so far.
          {off > 0 ? ` the other ${off} were for thinking.` : " not one day off."}
        </div>
      </div>
    </>
  );
}

function Calendar(props: SlideProps) {
  const { stats } = props;
  const cols = heatColumns(stats);
  const half = Math.ceil(cols.length / 2);
  const rows = [cols.slice(0, half), cols.slice(half)];
  const active = activeDays(stats);
  const off = stats.calendarData.length - active;
  if (props.calendar !== "ribbons") return <EveryDay {...props} />;
  return (
    <div className={s.body}>
      <div className={`${s.in} ${s.lead}`} style={at(80)}>
        the whole year, day by day
      </div>
      <div className={s.heat}>
        {rows.map((row, r) => (
          <div key={r} className={s.heatRow} style={{ ["--n" as string]: half }}>
            {row.map((col, i) => (
              <div key={i} className={`${s.heatCol} ${s.grow}`} style={at(450 + (r * half + i) * 26)}>
                {col.map((level, j) => (
                  <i key={j} className={level < 0 ? s.cellPad : `${s.cell} ${s["l" + level]}`} />
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className={`${s.in} ${s.lead}`} style={at(1750)}>
        you showed up
      </div>
      <div className={`uw-serif ${s.land} ${s.big}`} style={at(1950)}>
        {active} <span>days</span>
      </div>
      <div className={`${s.in} ${s.line}`} style={at(2150)}>
        that&rsquo;s {showUpRate(stats)}% of the year so far.
        {off > 0 ? ` the other ${off} were for thinking.` : " not one day off."}
      </div>
    </div>
  );
}

function Biggest({ stats }: SlideProps) {
  const best = bestDay(stats);
  const count = fmt(best.count);
  return (
    <div className={`${s.body} ${s.center}`}>
      {best.count > 0 && (
        <div className={`${s.pop} ${s.burstSpot}`} style={at(1250)}>
          <Px w={150} h={150}>
            <Burst size={150} fill="var(--pop)" points={16}>
              <span className={`uw-type ${s.burstText}`}>{best.label}</span>
            </Burst>
          </Px>
        </div>
      )}
      <div className={`${s.in} ${s.lead}`} style={at(100)}>
        your biggest day
      </div>
      <div
        className={`uw-serif ${s.slam} ${s.huge}`}
        style={{ ...at(800), fontSize: `calc(var(--u) * ${fit(count, 70, 52)})` }}
      >
        {count}
      </div>
      <div className={`uw-serif ${s.in} ${s.unit}`} style={at(1350)}>
        contributions in one day.
      </div>
      <div className={`${s.in} ${s.line}`} style={at(1750)}>
        {best.count > 0 ? "nobody has asked what happened." : "a quiet one, then."}
      </div>
    </div>
  );
}

function Streak({ stats }: SlideProps) {
  const gap = longestGap(stats);
  return (
    <div className={s.body}>
      <div className={`${s.in} ${s.lead}`} style={at(100)}>
        your longest run
      </div>
      <div className={`uw-serif ${s.land} ${s.big} ${s.bigger}`} style={at(750)}>
        {stats.longestStreak} <span>{stats.longestStreak === 1 ? "day" : "days"}</span>
      </div>
      <div className={`${s.in} ${s.line}`} style={at(1000)}>
        in a row, without missing one.
      </div>
      <div className={`${s.wipe} ${s.rule}`} style={at(1250)} />
      <div className={`${s.in} ${s.lead}`} style={at(1450)}>
        your longest break
      </div>
      <div className={`uw-serif ${s.land} ${s.big}`} style={at(1900)}>
        {gap} <span>{gap === 1 ? "day" : "days"}</span>
      </div>
      <div className={`${s.in} ${s.line}`} style={at(2100)}>
        {stats.totalCommits === 0 ? "and counting." : gap >= 3 ? "welcome back." : gap > 0 ? "you barely left." : "you never left."}
      </div>
    </div>
  );
}

function Languages({ stats }: SlideProps) {
  const langs = stats.topLanguages.slice(0, 3).map((l) => l.toLowerCase());
  const labels = ["fluent in", "conversational in", "can order a coffee in"];
  const sizes = [17, 13, 9.5];
  return (
    <div className={s.body}>
      {langs.length === 0 ? (
        <>
          <div className={`${s.in} ${s.lead}`} style={at(100)}>
            languages
          </div>
          <div className={`uw-serif ${s.in} ${s.big}`} style={at(300)}>
            still choosing a first one.
          </div>
        </>
      ) : (
        langs.map((lang, i) => (
          <div key={lang} className={s.langBlock}>
            <div className={`uw-type ${s.in} ${s.cap}`} style={at(120 + i * 620)}>
              {labels[i]}
            </div>
            <div className={s.mask}>
              <div
                className={`uw-serif ${s.up} ${s.lang}`}
                style={{
                  ...at(420 + i * 620),
                  fontSize: `calc(var(--u) * ${fit(lang, 84, sizes[i], 0.5)})`,
                }}
              >
                {lang}
                {i === langs.length - 1 ? "." : ","}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

/** Plays each sound at its moment after the slide arrives, and drops any still waiting when it goes. */
function useCues(cues: [ms: number, play: () => void][], shift: number | undefined, still: boolean | undefined) {
  useEffect(() => {
    if (still) return;
    const timers = cues.map(([ms, play]) => window.setTimeout(play, ms + (shift ?? 0)));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
    // The cues are fixed when the slide mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

function Stamps({ stats, shift, still }: SlideProps) {
  const repos = (stats.repos ?? []).slice(0, 4);
  useCues(
    repos.map((_, i) => [700 + i * 260 + 140, () => sfx.stamp()]),
    shift,
    still
  );
  const turns = [-4, 3, 2.5, -3];
  return (
    <div className={`${s.body} ${s.center}`}>
      <div className={`${s.in} ${s.lead}`} style={at(100)}>
        {repos.length ? "every repo you pushed to gets a stamp." : "no public repos this year."}
      </div>
      {repos.length > 0 ? (
        <div className={s.stampSheet}>
          {repos.map((repo, i) => (
            <div key={repo.owner + repo.name} className={s.stampDrop} style={{ ...at(700 + i * 260), ["--turn" as string]: `${turns[i]}deg` }}>
              <Px w={186} h={242}>
                <RepoStamp repo={repo} year={stats.year} size={186} row={repos} />
              </Px>
            </div>
          ))}
        </div>
      ) : (
        <div className={`${s.in} ${s.line}`} style={at(500)}>
          the stamps are still in the post.
        </div>
      )}
      {repos.length > 0 && (
        <div className={`${s.in} ${s.line}`} style={at(900 + repos.length * 260)}>
          face value: commits. no refunds.
        </div>
      )}
    </div>
  );
}

function Verdict({ stats, shift, still }: SlideProps) {
  const p = persona(stats);
  useCues(
    [
      [420, () => sfx.dot(0)],
      [640, () => sfx.dot(1)],
      [860, () => sfx.dot(2)],
      [1150, () => sfx.title()],
    ],
    shift,
    still
  );
  const size = p.title.length <= 14 ? 15 : p.title.length <= 24 ? 12.5 : p.title.length <= 34 ? 10.5 : 9;
  return (
    <div className={`${s.body} ${s.center}`}>
      <div className={`${s.pop} ${s.verdictBurst}`} style={at(1550)}>
        <Px w={120} h={120}>
          <Burst size={120} fill="var(--pop)" points={14}>
            <span className={`uw-serif ${s.burstYear}`}>{stats.year}</span>
          </Burst>
        </Px>
      </div>
      <div className={`uw-type ${s.in} ${s.cap} ${s.capLight}`} style={at(150)}>
        your unofficial title is
      </div>
      <div className={s.dots} aria-hidden>
        <i style={at(420)} />
        <i style={at(640)} />
        <i style={at(860)} />
      </div>
      <div className={`${s.stampIn} ${s.plate}`} style={at(1150)}>
        <div className="uw-serif" style={{ fontSize: `calc(var(--u) * ${size})` }}>
          {p.title}
        </div>
      </div>
      <div className={`${s.in} ${s.verdictLine}`} style={at(1650)}>
        {p.verdict}
      </div>
      <div className={s.chipRow}>
        {p.traits.map((t, i) => (
          <span key={t} className={`${s.chip} ${s.pop}`} style={at(1850 + i * 110)}>
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The last slide: the things you can post, side by side. Swipe between them, then share one. */
function Outro({ onDone, stats, username, theme, avatarUrl, still }: SlideProps) {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const onScroll = () => {
    const el = track.current;
    if (el) setActive(Math.round(el.scrollLeft / (el.scrollWidth / SHARE.length)));
  };
  const go = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: (el.scrollWidth / SHARE.length) * i, behavior: "smooth" });
  };
  const card = { stats, username, theme, avatarUrl };
  return (
    <div className={`${s.body} ${s.center} ${s.outroBody}`}>
      <div className={`${s.in} ${s.lead}`} style={at(100)}>
        that was your year. take one with you.
      </div>
      <div ref={track} className={`${s.in} ${s.options}`} style={at(500)} onScroll={onScroll} role="button" aria-label="Share designs">
        {SHARE.map((design, i) => (
          <div key={design.layout} className={s.option}>
            {design.layout === "collect" ? (
              <div className={s.optionCard}>
                <CardStage {...card} reveal={!still} />
              </div>
            ) : (
              <div className={s.optionPost} onClick={() => go(i)}>
                <div>
                  <Card {...card} layout={design.layout} format="post" />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className={`${s.in} ${s.optionDots}`} style={at(1900)}>
        {SHARE.map((design, i) => (
          <button key={design.layout} type="button" aria-pressed={i === active} onClick={() => go(i)}>
            {design.label}
          </button>
        ))}
      </div>
      <button type="button" className={`${s.pop} ${s.cta}`} style={at(2100)} onClick={() => onDone(SHARE[active].layout)}>
        share this one
      </button>
    </div>
  );
}

const BODIES = [Intro, Total, Calendar, Biggest, Streak, Languages, Stamps, Verdict, Outro];

/** How long the outgoing slide stays mounted, in ms. */
const LEAVE_MS = 720;
/** Content waits this long while its slide arrives. */
const ARRIVE_MS = 380;

export default function Story(props: StoryProps) {
  const { theme, onDone } = props;
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [arriving, setArriving] = useState(false);
  const [still, setStill] = useState(false);
  const [paused, setPaused] = useState(false);
  const [scale, setScale] = useState(390 / 480);

  // Each slide takes its own three of the colourway's inks.
  const inks = INKS[theme];
  const slideInks = useMemo(
    () => BACKDROPS.map((_, i) => [inks[i % 4], inks[(i + 1) % 4], inks[(i + 2) % 4]]),
    [inks]
  );
  /** What sits behind slide `i`, or nothing. */
  const backdrop = (i: number): FieldKind | null => {
    const kind = BACKDROPS[i];
    if (kind === "none") return null;
    if (kind === null) return props.calendar === "ribbons" ? "year" : null;
    return kind;
  };

  // Browsers only allow sound after a tap, so the track starts on the first one unless the
  // viewer has turned it off before. With no track on the site, the button is not shown.
  const song = useRef<Soundtrack | null>(null);
  const [silent, setSilent] = useState(false);
  const [sound, setSound] = useState(true);
  const [heard, setHeard] = useState(false);
  useEffect(() => {
    if (HAS_TRACK) {
      song.current = new Soundtrack(() => (song.current = null));
      // with no track on the server the button still works: it turns the small sounds on and off
      fetch(TRACK, { method: "HEAD" })
        .then((response) => {
          if (!response.ok || !(response.headers.get("content-type") ?? "").startsWith("audio")) song.current = null;
        })
        .catch(() => (song.current = null));
    }
    try {
      if (window.localStorage.getItem("sound") === "off") setSound(false);
    } catch {
      /* private browsing: keep the default */
    }
    return () => {
      song.current?.stop();
      sfx.enable(false);
    };
  }, []);
  const wake = () => {
    if (sound && !heard) {
      sfx.enable(true);
      sfx.chord(indexRef.current);
      song.current?.start();
      setHeard(true);
    }
  };
  const toggleSound = () => {
    const on = !(sound && heard);
    setSound(on);
    setHeard(on);
    sfx.enable(on);
    if (on) sfx.chord(indexRef.current);
    if (on) song.current?.start();
    else song.current?.stop();
    try {
      window.localStorage.setItem("sound", on ? "on" : "off");
    } catch {
      /* nothing to remember it in */
    }
  };

  const stage = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const indexRef = useRef(0);
  const stillRef = useRef(false);
  const elapsed = useRef(0);
  const frozen = useRef(false); // reduced motion or ?slide=N: never auto-advance
  const holding = useRef(false);
  const pausedRef = useRef(false); // the viewer asked for time to read
  const hold = useRef<{ timer: number; x: number } | null>(null);
  const leaveTimer = useRef(0);

  const go = useCallback((next: number, instant = false) => {
    const clamped = Math.max(0, Math.min(SLIDES - 1, next));
    const from = indexRef.current;
    if (clamped === from) return;
    indexRef.current = clamped;
    elapsed.current = 0;
    window.clearTimeout(leaveTimer.current);
    if (instant || stillRef.current) {
      setPrev(null);
      setArriving(false);
    } else {
      setPrev(from);
      setArriving(true);
      sfx.turn();
      leaveTimer.current = window.setTimeout(() => setPrev(null), LEAVE_MS);
    }
    sfx.chord(clamped);
    setIndex(clamped);
  }, []);

  const next = useCallback(() => {
    if (indexRef.current < SLIDES - 1) go(indexRef.current + 1);
  }, [go]);
  const back = useCallback(() => go(indexRef.current - 1), [go]);

  // Starting state from the URL and the viewer's motion setting.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const param = new URLSearchParams(window.location.search).get("slide");
    if (reduce) {
      stillRef.current = true;
      setStill(true);
    }
    if (reduce || param !== null) frozen.current = true;
    if (param !== null && !Number.isNaN(parseInt(param, 10))) go(parseInt(param, 10), true);
    return () => window.clearTimeout(leaveTimer.current);
  }, [go]);

  // Stage units follow the stage width.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / 480);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The clock: fills the current segment and moves on when it is full.
  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      const duration = DURATIONS[indexRef.current];
      if (!frozen.current && !holding.current && !pausedRef.current && Number.isFinite(duration)) {
        elapsed.current += dt;
        if (elapsed.current >= duration) next();
      }
      if (fill.current) {
        const done = Number.isFinite(duration) ? Math.min(1, elapsed.current / duration) : 0;
        fill.current.style.transform = `scaleX(${frozen.current ? 1 : done})`;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [next]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") {
        back();
      } else if (e.key === "Escape") {
        onDone();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, back, onDone]);

  /** Stops the clock so a slide stays until the viewer taps on. */
  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
  };

  const isControl = (target: EventTarget) => !!(target as HTMLElement).closest("button, [role=button]");

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!(e.target as HTMLElement).closest("[data-sound]")) wake();
    if (isControl(e.target)) return;
    const timer = window.setTimeout(() => {
      holding.current = true;
    }, HOLD_MS);
    hold.current = { timer, x: e.clientX };
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const press = hold.current;
    hold.current = null;
    if (!press) return;
    window.clearTimeout(press.timer);
    if (holding.current) {
      // A hold only pauses; letting go resumes.
      holding.current = false;
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (press.x - rect.left < rect.width / 4) back();
    else next();
  };

  const onPointerCancel = () => {
    if (hold.current) window.clearTimeout(hold.current.timer);
    hold.current = null;
    holding.current = false;
  };

  const vars = { ["--k" as string]: scale, ["--u" as string]: `${(scale * 4.8).toFixed(3)}px` };
  // The outgoing slide keeps its key, so it is not remounted while it leaves.
  const mounted = prev === null ? [index] : [prev, index];

  return (
    <div className={s.root}>
      <div
        ref={stage}
        className={`uw-card ${s.stage} ${s["bg" + index]} ${still ? s.still : ""} ${paused ? s.paused : ""}`}
        data-theme={theme}
        style={vars}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onPointerLeave={onPointerCancel}
      >
        {mounted.map((i) => {
          const Body = BODIES[i];
          const leaving = i !== index;
          const entering = !leaving && arriving;
          const tease = still || frozen.current ? null : i === 0 ? `hello, @${props.username}.` : TEASES[i];
          const shift = (entering ? ARRIVE_MS : 0) + (tease ? TEASE_MS : 0);
          return (
            <div
              key={i}
              className={`${s.slide} ${s["bg" + i]} ${leaving ? s.leave : ""} ${entering ? s.enter : ""}`}
              style={{ ["--shift" as string]: `${shift}ms`, ["--fg" as string]: inkText(inks[i % 4]), ["--pop" as string]: inkText(inks[i % 4]) }}
            >
              <div className={s.sheet} />
              {backdrop(i) && (
                <div className={`${s.figure} ${s.ribbons} ${s["k_" + backdrop(i)]} ${backdrop(i) === "year" ? s["m" + i] : ""}`} aria-hidden>
                  <LiveField kind={backdrop(i)!} inks={slideInks[i]} stats={props.stats} still={still} paused={paused} />
                </div>
              )}
              {tease && <div className={s.tease}>{tease}</div>}
              <div className={s.content}>
                <Body {...props} still={still} shift={shift} />
              </div>
            </div>
          );
        })}

        <Grain dark />

        <div className={s.bars} aria-hidden>
          {Array.from({ length: SLIDES }, (_, i) => (
            <span key={i} className={s.bar}>
              <span
                ref={i === index ? fill : undefined}
                className={s.barFill}
                style={{ transform: `scaleX(${i < index ? 1 : 0})` }}
              />
            </span>
          ))}
        </div>

        {!silent && (
          <button type="button" data-sound className={s.sound} onClick={toggleSound} aria-pressed={sound && heard}>
            {sound && heard ? "sound on" : heard || !sound ? "sound off" : "tap for sound"}
          </button>
        )}

        {index < SLIDES - 1 && !still && !frozen.current && (
          <button type="button" className={s.pause} onClick={togglePause} aria-pressed={paused}>
            {paused ? "paused" : "pause"}
          </button>
        )}

        {index < SLIDES - 1 && (
          <button type="button" className={s.skip} onClick={() => onDone()}>
            skip
          </button>
        )}
      </div>
    </div>
  );
}
