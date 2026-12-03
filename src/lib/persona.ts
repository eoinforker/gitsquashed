import { MONTHS, Stats, activeDays, bestDay, longestGap, monthTotals, showUpRate, weekendShare } from "./stats";

export interface Persona {
  /** The unofficial job title. */
  title: string;
  /** One dry line explaining it, built from the numbers. */
  verdict: string;
  /** Three short facts to show as chips. */
  traits: string[];
}

const FULL_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const median = (values: number[]) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

/**
 * Who you were on GitHub this year. The first rule that fits wins, most distinctive first.
 * Everything is worked out from the person's own numbers; nothing compares them to anyone else.
 */
export function persona(s: Stats): Persona {
  const total = s.totalCommits;
  const active = activeDays(s);
  const rate = showUpRate(s);
  const weekend = weekendShare(s);
  const best = bestDay(s);
  const gap = longestGap(s);
  const day = s.mostActiveDay.name;
  const lang = s.topLanguages[0];

  const months = monthTotals(s);
  const peak = months.indexOf(Math.max(...months));
  const peakShare = total ? Math.round((months[peak] / total) * 100) : 0;

  const half = Math.floor(s.calendarData.length / 2);
  const first = s.calendarData.slice(0, half).reduce((n, d) => n + d.contributionCount, 0);
  const second = total - first;
  const typical = median(s.calendarData.map((d) => d.contributionCount).filter((n) => n > 0));

  const traits = [
    `${s.longestStreak}-day streak`,
    `showed up ${rate}% of days`,
    best.count > 0 ? `${best.count} on ${best.label}` : `${active} active days`,
  ];

  const make = (title: string, verdict: string): Persona => ({ title, verdict, traits });

  if (total === 0) {
    return make("Professional Observer", "Not one contribution all year. A spotless record.");
  }
  if (weekend >= 30) {
    return make(
      "Weekend Shift Supervisor",
      `${weekend}% of your year happened on a Saturday or Sunday. Everyone else was at brunch.`
    );
  }
  if (s.longestStreak >= 60) {
    return make(
      "Keeper of the Unbroken Streak",
      `${s.longestStreak} days in a row without a day off. Somebody should check on you.`
    );
  }
  if (typical > 0 && best.count >= 50 && best.count / typical >= 12) {
    return make(
      "One-Day Wonder",
      `${best.count} contributions on ${best.label}. The rest of the year was the encore.`
    );
  }
  if (peakShare >= 35) {
    return make(
      `${FULL_MONTHS[peak]} Person`,
      `${peakShare}% of your whole year happened in ${MONTHS[peak]}. The other months send their regards.`
    );
  }
  if (gap >= 30) {
    return make(
      "The Comeback",
      `You vanished for ${gap} days, then came back as if nothing had happened.`
    );
  }
  if (rate >= 80) {
    return make(
      "Suspiciously Consistent",
      `You showed up ${rate}% of days. Hobbies are also an option.`
    );
  }
  if (first > 0 && second / first >= 2) {
    return make(
      "Late Bloomer",
      `The second half of your year did ${(second / first).toFixed(1)} times the work of the first.`
    );
  }
  if (second > 0 && first / second >= 2) {
    return make("Front-Loader", "You did most of it early and coasted from there. Respect.");
  }
  if (rate <= 20) {
    return make(
      "Occasional Visitor",
      `${active} days of activity all year. Quality over quantity, presumably.`
    );
  }
  if (day === "Friday") {
    return make("Friday Deployer", "Your busiest day is Friday. Bold.");
  }
  if (day === "Monday") {
    return make("Monday Person", "Your busiest day is Monday. Unsettling.");
  }
  return make(
    lang ? `Chief ${day} Officer of ${lang}` : `Chief ${day} Officer`,
    `${day}s did most of the work. The other six days were support staff.`
  );
}
