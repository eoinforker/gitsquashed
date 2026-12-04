import { MONTHS, Stats, activeDays, bestDay, fmt, longestGap, monthTotals, showUpRate, weekendShare } from "./stats";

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
    best.count > 0 ? `${fmt(best.count)} on ${best.label}` : `${active} active days`,
  ];

  // Each kind of year has several titles. Which one you get is fixed by how your January and
  // February went, so it does not change every time you push.
  const seed = s.calendarData.slice(0, 59).reduce((sum, d, i) => sum + d.contributionCount * (i + 1), s.year);
  const make = (titles: string[], verdict: string): Persona => ({ title: titles[seed % titles.length], verdict, traits });

  if (total === 0) {
    return make(
      ["Professional Observer", "Silent Partner", "Read-Only Member", "Gap Year Scholar", "Minister without Portfolio", "Keeper of the Empty Calendar"],
      "Nothing public this year. A spotless record, or a private one."
    );
  }
  if (weekend >= 30) {
    return make(
      ["Weekend Shift Supervisor", "Saturday Night Committer", "Head of Sunday Operations", "Out-of-Hours Engineer", "Weekend Warden", "Brunch Abstainer", "Seven-Day Weekender", "Director of No Days Off"],
      `${weekend}% of your year happened on a Saturday or Sunday. Everyone else was at brunch.`
    );
  }
  if (s.longestStreak >= 60) {
    return make(
      ["Keeper of the Unbroken Streak", "Chain Custodian", "Attendance Record Holder", "The One Who Never Missed", "Streak Accountant", "Perfect Attendance Prefect", "Calendar Completionist", "Head of Not Stopping"],
      `${s.longestStreak} days in a row without a day off. Somebody should check on you.`
    );
  }
  if (typical > 0 && best.count >= 50 && best.count / typical >= 12) {
    return make(
      ["One-Day Wonder", "Single-Day Event", "Big Bang Theorist", "The Great Push", "Deadline Meteorologist", "Patron Saint of the Big Merge", "Lightning in a Calendar", "Twenty-Four Hour Legend"],
      `${fmt(best.count)} contributions on ${best.label}. The rest of the year was the encore.`
    );
  }
  if (peakShare >= 35) {
    const month = FULL_MONTHS[peak];
    return make(
      [`${month} Person`, `Employee of ${month}`, `${month}'s Finest`, `Honorary Citizen of ${month}`, `${month} Enthusiast`, `Mayor of ${month}`, `${month} Maximalist`, `Seasonal Specialist`],
      `${peakShare}% of your whole year happened in ${MONTHS[peak]}. The other months send their regards.`
    );
  }
  if (gap >= 30) {
    return make(
      ["The Comeback", "Returning Champion", "Sabbatical Graduate", "Long-Lost Contributor", "Back From the Wilderness", "Prodigal Committer", "The Sequel", "Reappearing Act"],
      `You vanished for ${gap} days, then came back as if nothing had happened.`
    );
  }
  if (rate >= 80) {
    return make(
      ["Suspiciously Consistent", "Human Cron Job", "The Metronome", "Daily Driver", "Creature of Habit", "Reliable to a Fault", "The Regular", "Clockwork Correspondent"],
      `You showed up ${rate}% of days. Hobbies are also an option.`
    );
  }
  if (first > 0 && second / first >= 2) {
    return make(
      ["Late Bloomer", "Second-Half Specialist", "Slow Starter, Strong Finisher", "Autumn Statement", "Back-Nine Player", "The Plot Twist", "Strong Finisher"],
      `The second half of your year did ${(second / first).toFixed(1)} times the work of the first.`
    );
  }
  if (second > 0 && first / second >= 2) {
    return make(
      ["Front-Loader", "Early Bird", "Head Start Holder", "First-Half Hero", "Spring Sprinter", "Peaked Early, Gracefully", "Opening Act"],
      "You did most of it early and coasted from there. Respect."
    );
  }
  if (rate <= 20) {
    return make(
      ["Occasional Visitor", "Rare Sighting", "Guest Appearance", "Special Guest Star", "Limited Edition", "Seasonal Migrant", "Cameo Artist", "Blue Moon Committer"],
      `${active} days of activity all year. Quality over quantity, presumably.`
    );
  }

  // what the repositories say
  const repos = s.repos ?? [];
  const pushed = repos.reduce((n, r) => n + r.commits, 0);
  if (repos.length >= 2 && pushed > 0 && repos[0].commits / pushed >= 0.7) {
    const name = repos[0].name;
    const share = Math.round((repos[0].commits / pushed) * 100);
    const named = name.length <= 14 ? [`Devoted to ${name}`, `Keeper of ${name}`, `${name} Loyalist`] : [];
    return make(
      ["One-Repo Romantic", "Monogamous Maintainer", "Single-Project Household", ...named],
      `${share}% of your public commits went to ${name}. The other repos noticed.`
    );
  }
  if (repos.length >= 8 && pushed > 0 && repos[0].commits / pushed < 0.3) {
    return make(
      ["Serial Starter", "Repository Collector", "Jack of All Repos", "Portfolio Manager", "Spinner of Plates", "Side-Project Landlord"],
      `${repos.length} repos on the go and no clear favourite. Brave.`
    );
  }
  if (total >= 5000) {
    return make(
      ["Industrial Output", "Commit Factory Foreman", "Volume Dealer", "Heavy Machinery", "Assembly Line Manager", "Prolific to a Worrying Degree"],
      `${fmt(total)} contributions. That is ${Math.round(total / Math.max(1, s.calendarData.length))} a day, every day.`
    );
  }
  if (s.starsEarned >= 10000) {
    return make(
      ["Local Celebrity", "Star Collector", "Crowd Favourite", "People's Champion", "Well Reviewed", "Applause Recipient"],
      `${fmt(s.starsEarned)} stars. Strangers approve of you.`
    );
  }

  const byDay: Record<string, string[]> = {
    Monday: ["Monday Person", "Start-of-Week Enthusiast", "Monday Morning Quarterback", "Mondays, Embraced"],
    Tuesday: ["Tuesday Loyalist", "Tuesday's Child", "Patron of the Least Loved Day", "Chief Tuesday Officer"],
    Wednesday: ["Midweek Specialist", "Hump Day Hero", "Wednesday Regular", "Middle Manager of the Week"],
    Thursday: ["Thursday Thinker", "Almost-Friday Engineer", "Thursday Regular", "Friday Eve Specialist"],
    Friday: ["Friday Deployer", "End-of-Week Gambler", "Friday Afternoon Optimist", "Read-Only Friday Refuser"],
    Saturday: ["Saturday Regular", "Saturday Shift Lead", "Weekend Opener"],
    Sunday: ["Sunday Scholar", "Sunday Service", "Day-of-Rest Objector"],
  };
  const withLanguage = lang && lang.length <= 12 ? [`Chief ${day} Officer of ${lang}`, `${lang} ${day} Club President`, `${day} ${lang} Correspondent`] : [`Chief ${day} Officer`];
  const verdict =
    day === "Friday"
      ? "Your busiest day is Friday. Bold."
      : day === "Monday"
        ? "Your busiest day is Monday. Unsettling."
        : `${day}s did most of the work. The other six days were support staff.`;
  return make([...(byDay[day] ?? []), ...withLanguage], verdict);
}
