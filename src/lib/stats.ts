export interface ContributionDay {
  contributionCount: number;
  date: string;
  weekday: number;
}

export interface Stats {
  longestStreak: number;
  totalCommits: number;
  commitRank: string;
  calendarData: ContributionDay[];
  mostActiveDay: { name: string; commits: number };
  mostActiveMonth: { name: string; commits: number };
  starsEarned: number;
  topLanguages: string[];
  year: number;
}

export const MONTHS = [
  "jan", "feb", "mar", "apr", "may", "jun",
  "jul", "aug", "sep", "oct", "nov", "dec",
];

export const fmt = (n: number) => n.toLocaleString("en-GB");

/** Days with at least one contribution. */
export const activeDays = (s: Stats) =>
  s.calendarData.filter((d) => d.contributionCount > 0).length;

/** Contributions per month, January first. */
export function monthTotals(s: Stats): number[] {
  const totals = new Array(12).fill(0);
  for (const d of s.calendarData) {
    totals[parseInt(d.date.slice(5, 7), 10) - 1] += d.contributionCount;
  }
  return totals;
}

/**
 * The year as columns of seven days (Sunday first), padded so every column is full.
 * Each cell is a level from 0 (nothing) to 4 (busiest), or -1 for padding.
 */
export function heatColumns(s: Stats): number[][] {
  // Levels follow the quartiles of the active days, so one huge day doesn't wash out the rest.
  const active = s.calendarData
    .map((d) => d.contributionCount)
    .filter((n) => n > 0)
    .sort((a, b) => a - b);
  const q = (p: number) => active[Math.min(active.length - 1, Math.floor(active.length * p))] ?? 1;
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  const level = (n: number) => (n === 0 ? 0 : n <= q1 ? 1 : n <= q2 ? 2 : n <= q3 ? 3 : 4);
  const cols: number[][] = [];
  let col: number[] = [];
  s.calendarData.forEach((d, i) => {
    if (i === 0) col = new Array(d.weekday).fill(-1);
    col.push(level(d.contributionCount));
    if (col.length === 7) {
      cols.push(col);
      col = [];
    }
  });
  if (col.length) {
    while (col.length < 7) col.push(-1);
    cols.push(col);
  }
  return cols;
}

/** "Top 5%-10%" becomes "top 5–10%". */
export const rankLabel = (rank: string) =>
  rank.toLowerCase().replace(/%-/, "–").replace(/\s+/g, " ");

/** The single busiest day of the year. */
export function bestDay(s: Stats): { label: string; count: number } {
  const top = s.calendarData.reduce(
    (best, d) => (d.contributionCount > best.contributionCount ? d : best),
    s.calendarData[0] ?? { contributionCount: 0, date: `${s.year}-01-01`, weekday: 0 }
  );
  const day = parseInt(top.date.slice(8, 10), 10);
  return { label: `${day} ${MONTHS[parseInt(top.date.slice(5, 7), 10) - 1]}`, count: top.contributionCount };
}

/** Share of the year's contributions made on a Saturday or Sunday, as a whole percentage. */
export function weekendShare(s: Stats): number {
  const total = s.calendarData.reduce((n, d) => n + d.contributionCount, 0);
  if (!total) return 0;
  const weekend = s.calendarData
    .filter((d) => d.weekday === 0 || d.weekday === 6)
    .reduce((n, d) => n + d.contributionCount, 0);
  return Math.round((weekend / total) * 100);
}

/** Share of the days so far with at least one contribution, as a whole percentage. */
export const showUpRate = (s: Stats) =>
  s.calendarData.length ? Math.round((activeDays(s) / s.calendarData.length) * 100) : 0;

/** The longest run of days with no contributions. */
export function longestGap(s: Stats): number {
  let run = 0;
  let longest = 0;
  for (const d of s.calendarData) {
    run = d.contributionCount === 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  return longest;
}

/** The three busiest months, busiest first. */
export function topMonths(s: Stats): string[] {
  const full = [
    "january", "february", "march", "april", "may", "june",
    "july", "august", "september", "october", "november", "december",
  ];
  return monthTotals(s)
    .map((n, i) => ({ n, i }))
    .filter((m) => m.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 3)
    .map((m) => full[m.i]);
}

/** A job title nobody gave you, worked out from how the year went. */
export function unofficialTitle(s: Stats): string {
  const day = s.mostActiveDay.name;
  const lang = s.topLanguages[0];
  if (weekendShare(s) >= 30) return "Weekend Shift Supervisor";
  if (s.longestStreak >= 30) return "Keeper of the Unbroken Streak";
  if (activeDays(s) === 0) return "Professional Observer";
  return lang ? `Chief ${day} Officer of ${lang}` : `Chief ${day} Officer`;
}

/** Dry one-liners about the year. Every one is worked out from the numbers. */
export function facts(s: Stats): string[] {
  const out: string[] = [];
  const active = activeDays(s);
  const off = s.calendarData.length - active;
  const best = bestDay(s);
  const gap = longestGap(s);
  const weekend = weekendShare(s);
  if (best.count > 0) out.push(`${best.count} contributions on ${best.label}. Nobody has asked what happened.`);
  if (off > 0) out.push(`${off} days with nothing at all. Those were for thinking.`);
  if (gap >= 3) out.push(`Longest break: ${gap} days. Welcome back.`);
  if (weekend >= 20) out.push(`${weekend}% of it happened on a weekend.`);
  else if (active > 0) out.push(`Weekends stayed weekends. Rare.`);
  return out;
}
