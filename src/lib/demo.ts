import type { ContributionDay, Stats } from "./stats";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Made-up numbers in the same shape as /api/stats, for previewing the cards without a token. */
export function demoStats(year = new Date().getUTCFullYear()): Stats {
  let seed = 20260117;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const today = new Date();
  const end = new Date(Date.UTC(year, 11, 31));
  const last = today < end ? today : end;
  const days: ContributionDay[] = [];
  for (let d = new Date(Date.UTC(year, 0, 1)); d <= last; d.setUTCDate(d.getUTCDate() + 1)) {
    const weekday = d.getUTCDay();
    const month = d.getUTCMonth();
    const weekend = weekday === 0 || weekday === 6;
    const season = 0.55 + 0.45 * Math.sin(((month + 1) / 12) * Math.PI * 2.2);
    const quiet = rand() < (weekend ? 0.55 : 0.14);
    const burst = rand() < 0.07 ? 3 : 1;
    const count = quiet ? 0 : Math.round((1 + rand() * 9) * (0.5 + season) * burst);
    days.push({ contributionCount: count, date: d.toISOString().slice(0, 10), weekday });
  }

  const total = days.reduce((n, d) => n + d.contributionCount, 0);
  const byMonth = new Array(12).fill(0);
  const byDay = new Array(7).fill(0);
  let streak = 0;
  let longest = 0;
  for (const d of days) {
    byMonth[parseInt(d.date.slice(5, 7), 10) - 1] += d.contributionCount;
    byDay[d.weekday] += d.contributionCount;
    streak = d.contributionCount > 0 ? streak + 1 : 0;
    longest = Math.max(longest, streak);
  }
  const m = byMonth.indexOf(Math.max(...byMonth));
  const w = byDay.indexOf(Math.max(...byDay));

  return {
    longestStreak: longest,
    totalCommits: total,
    commitRank: total >= 2000 ? "Top 1%-3%" : "Top 5%-10%",
    calendarData: days,
    mostActiveDay: { name: WEEKDAYS[w], commits: Math.round(byDay[w] / (days.length / 7)) },
    mostActiveMonth: { name: MONTH_NAMES[m], commits: byMonth[m] },
    starsEarned: 1284,
    topLanguages: ["TypeScript", "Rust", "Python"],
    repos: ([
      { name: "pocket-radio", owner: "yourname", commits: 412, language: "Rust" },
      { name: "night-bus", owner: "yourname", commits: 268, language: "TypeScript" },
      { name: "paper-planes", owner: "yourname", commits: 151, language: "Python" },
      { name: "plant-diary", owner: "a-friend", commits: 96, language: "TypeScript" },
      { name: "lighthouse", owner: "a-friend", commits: 54, language: "Rust" },
      { name: "dotfiles", owner: "yourname", commits: 23, language: null },
    ] as { name: string; owner: string; commits: number; language: string | null }[]).map((repo, i) => ({
      ...repo,
      // a made-up rhythm for each one: a busy stretch somewhere in the year
      weeks: Array.from({ length: 53 }, (_, w) =>
        Math.max(0, Math.round((repo.commits / 14) * Math.exp(-Math.pow((w - 8 - i * 8) / (5 + i), 2)) + ((w * (i + 3)) % 5 === 0 ? 2 : 0)))
      ),
    })),
    year,
  };
}
