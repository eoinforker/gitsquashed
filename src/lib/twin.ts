import { Stats, monthTotals } from "./stats";

export interface Twin {
  /** 0 to 100: how alike two people's years were. */
  score: number;
  /** A short name for the result. */
  label: string;
  /** One dry line about it. */
  verdict: string;
  /** Languages both people have in their top three. */
  shared: string[];
}

/** How alike two lists of numbers are in shape, from 0 (nothing alike) to 1 (identical). */
function alike(a: number[], b: number[]): number {
  const dot = a.reduce((n, x, i) => n + x * b[i], 0);
  const size = (v: number[]) => Math.sqrt(v.reduce((n, x) => n + x * x, 0));
  const denom = size(a) * size(b);
  if (!denom) return 0;
  // Two lists of positive numbers always look fairly alike, so stretch the top half of the
  // range: anything under 0.5 counts as nothing in common.
  return Math.max(0, (dot / denom - 0.5) / 0.5);
}

const byWeekday = (s: Stats) => {
  const days = new Array(7).fill(0);
  for (const d of s.calendarData) days[d.weekday] += d.contributionCount;
  return days;
};

/**
 * Compares two people's years. The score is 40% which weekdays they work, 40% which months
 * they were busy, and 20% how many of their top languages overlap.
 */
export function twin(a: Stats, b: Stats): Twin {
  const week = alike(byWeekday(a), byWeekday(b));
  const year = alike(monthTotals(a), monthTotals(b));
  const langsA = new Set(a.topLanguages);
  const shared = b.topLanguages.filter((l) => langsA.has(l));
  const union = new Set([...a.topLanguages, ...b.topLanguages]).size;
  const langs = union ? shared.length / union : 0;
  const score = Math.round((week * 0.4 + year * 0.4 + langs * 0.2) * 100);

  const [label, verdict] =
    score >= 85
      ? ["separated at birth", "Same days, same months, same languages. One of you is redundant."]
      : score >= 65
      ? ["suspiciously similar", "You keep the same hours without ever agreeing to."]
      : score >= 45
      ? ["distant cousins", "Some overlap. You would recognise each other at a wedding."]
      : ["complete opposites", "Nothing in common. Good team, probably."];

  return { score, label, verdict, shared };
}
