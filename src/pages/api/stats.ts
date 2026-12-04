import type { NextApiRequest, NextApiResponse } from "next";
import { Octokit } from "@octokit/rest";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { YEAR } from "@/lib/brand";


interface ContributionDay {
  contributionCount: number;
  date: string;
  weekday: number;
}

interface GitHubStats {
  longestStreak: number;
  totalCommits: number;
  commitRank: string;
  calendarData: ContributionDay[];
  mostActiveDay: {
    name: string;
    commits: number;
  };
  mostActiveMonth: {
    name: string;
    commits: number;
  };
  starsEarned: number;
  topLanguages: string[];
  /** Public repositories the user committed to this year, busiest first. */
  repos: { name: string; owner: string; commits: number; language: string | null; description: string | null; weeks: number[] }[];
  year: number;
}

/** Commits per week of the year (53 slots) from a repository's dated contributions. */
function weeksOf(nodes: { occurredAt: string; commitCount: number }[], year: number): number[] {
  const weeks = new Array(53).fill(0);
  const start = Date.UTC(year, 0, 1);
  for (const node of nodes) {
    const week = Math.floor((new Date(node.occurredAt).getTime() - start) / (7 * 86400000));
    if (week >= 0 && week < 53) weeks[week] += node.commitCount;
  }
  return weeks;
}

/** Fewer public commits than this in the year: fall back to the main language of the user's repositories. */
const MIN_YEAR_COMMITS = 3;

/**
 * Top 3 languages of the year.
 * Main source: the repositories the user committed to in that year (their own and other people's).
 * Each repository adds its languages by share of code, weighted by the square root of the user's
 * commits there, so one very busy repository does not hide all the others.
 * Fallback, when the user has fewer than MIN_YEAR_COMMITS public commits in the year (for example
 * people who work in private repositories): the main language of each of the user's repositories.
 */
function getTopLanguages(userData: any): string[] {
  const byRepo: any[] =
    userData.contributionsCollection.commitContributionsByRepository ?? [];
  const yearCommits = byRepo.reduce(
    (sum, item) => sum + (item?.contributions?.totalCount || 0),
    0
  );

  const sizes: Record<string, number> = {};
  if (yearCommits >= MIN_YEAR_COMMITS) {
    for (const item of byRepo) {
      const total = item?.repository?.languages?.totalSize || 0;
      const weight = Math.sqrt(item?.contributions?.totalCount || 0);
      if (total <= 0 || weight <= 0) continue;
      for (const edge of item.repository.languages.edges || []) {
        sizes[edge.node.name] =
          (sizes[edge.node.name] || 0) + (edge.size / total) * weight;
      }
    }
  }

  if (Object.keys(sizes).length === 0) {
    for (const repo of userData.repositories.nodes) {
      if (repo.primaryLanguage?.name) {
        sizes[repo.primaryLanguage.name] =
          (sizes[repo.primaryLanguage.name] || 0) + 1;
      }
    }
  }

  return Object.entries(sizes)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)
    .map(([lang]) => lang);
}

/**
 * Determines the user's commit rank based on their total number of contributions
 * These thresholds are approximations based on general GitHub activity patterns
 */
function getCommitRank(totalCommits: number): string {
  if (totalCommits >= 5000) return "Top 0.5%-1%";
  if (totalCommits >= 2000) return "Top 1%-3%";
  if (totalCommits >= 1000) return "Top 5%-10%";
  if (totalCommits >= 500) return "Top 10%-15%";
  if (totalCommits >= 200) return "Top 25%-30%";
  if (totalCommits >= 50) return "Median 50%";
  return "Bottom 30%";
}

// Constants for date formatting
const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/**
 * GitHub Stats API endpoint
 * Fetches and processes a user's GitHub statistics including:
 * - Contribution data
 * - Commit patterns
 * - Repository stars
 * - Programming languages
 *
 * @param req - Incoming HTTP request with a 'username' query parameter and an optional
 *   'year' parameter (default: the current year). Every number is for that year only.
 * @returns JSON response with processed GitHub statistics
 */
async function live(req: NextApiRequest, res: Pick<NextApiResponse, "status" | "setHeader">) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    return res.status(500).json({
      error: "This server has no GitHub token yet. Set GITHUB_TOKEN and restart.",
    });
  }
  const octokit = new Octokit({ auth: token });

  try {
    const username = typeof req.query.username === "string" ? req.query.username : "";

    if (!username) {
      return res.status(400).json({ error: "Username parameter is required" });
    }

    // One year only, so a lookup can never be multiplied across every year since 2008.
    const year = parseInt(typeof req.query.year === "string" ? req.query.year : String(YEAR), 10);
    if (year !== YEAR) {
      return res.status(400).json({ error: `Only ${YEAR} is covered for now` });
    }

    // The year, up to today for the current year
    const yearStart = new Date(`${year}-01-01T00:00:00Z`);
    const yearEnd = new Date(`${year}-12-31T23:59:59Z`);
    const now = new Date();
    const to = now < yearEnd ? now : yearEnd;

    // GraphQL query to fetch user's GitHub data for the year
    const query = `
      query($username: String!, $from: DateTime!, $to: DateTime!, $repos: Int!, $days: Int!) {
        rateLimit {
          cost
          remaining
        }
        user(login: $username) {
          contributionsCollection(from: $from, to: $to) {
            commitContributionsByRepository(maxRepositories: $repos) {
              contributions(first: $days) {
                totalCount
                nodes {
                  occurredAt
                  commitCount
                }
              }
              repository {
                name
                description
                isPrivate
                owner {
                  login
                }
                primaryLanguage {
                  name
                }
                languages(first: 6, orderBy: {field: SIZE, direction: DESC}) {
                  totalSize
                  edges {
                    size
                    node {
                      name
                    }
                  }
                }
              }
            }
            contributionCalendar {
              totalContributions
              weeks {
                contributionDays {
                  contributionCount
                  date
                  weekday
                }
              }
            }
          }
          repositories(first: 100, orderBy: {field: STARGAZERS, direction: DESC}) {
            nodes {
              stargazerCount
              primaryLanguage {
                name
              }
            }
          }
        }
      }
    `;

    // Very busy accounts can be too much for GitHub to answer in one go: it gives up with a 502
    // or a timeout. When that happens, ask again for fewer repositories and less detail on each.
    const sizes: [repos: number, days: number][] = [[100, 100], [40, 60], [15, 30], [6, 10]];
    let graphqlResponse: any;
    for (let i = 0; i < sizes.length; i++) {
      try {
        graphqlResponse = await octokit.graphql(query, {
          username,
          from: yearStart.toISOString(),
          to: to.toISOString(),
          repos: sizes[i][0],
          days: sizes[i][1],
        });
        break;
      } catch (error: any) {
        const text = String(error?.message ?? "");
        const tooHeavy = [502, 503, 504].includes(error?.status) || /\b50[234]\b|timeout|timed out|something went wrong/i.test(text);
        if (!tooHeavy || i === sizes.length - 1) throw error;
      }
    }
    const userData = graphqlResponse.user;

    // note what the lookup cost against GitHub's hourly allowance
    try {
      const { env, ctx } = getCloudflareContext();
      const db = (env as { DB?: Store }).DB;
      const limit = graphqlResponse.rateLimit;
      if (db && limit) {
        const note = db
          .prepare("INSERT INTO events (kind, username, year, detail) VALUES (?, ?, ?, ?)")
          .bind("github", username.toLowerCase(), year, `cost ${limit.cost}, ${limit.remaining} left`)
          .run()
          .catch(() => undefined);
        ctx?.waitUntil?.(note);
      }
    } catch {
      // not on Cloudflare
    }

    // Process contribution data for the year (GitHub pads the calendar to full weeks)
    const fromDay = `${year}-01-01`;
    const toDay = to.toISOString().slice(0, 10);
    const contributionDays: ContributionDay[] =
      userData.contributionsCollection.contributionCalendar.weeks
        .flatMap((week: any) => week.contributionDays)
        .filter((day: any) => day.date >= fromDay && day.date <= toDay);

    // Calculate monthly contribution statistics
    const monthlyCommits: Record<string, number> = {};
    contributionDays.forEach((day: ContributionDay) => {
      const month = new Date(day.date).getMonth() + 1;
      const monthKey = month.toString().padStart(2, "0");
      monthlyCommits[monthKey] =
        (monthlyCommits[monthKey] || 0) + day.contributionCount;
    });

    // Calculate daily contribution patterns
    const dailyCommits: Record<string, number> = {};
    contributionDays.forEach((day: ContributionDay) => {
      dailyCommits[day.weekday] =
        (dailyCommits[day.weekday] || 0) + day.contributionCount;
    });

    // Find peak activity periods
    const [mostActiveMonth] = Object.entries(monthlyCommits).sort(
      ([, a], [, b]) => b - a
    );

    const [mostActiveDay] = Object.entries(dailyCommits).sort(
      ([, a], [, b]) => b - a
    );

    // Calculate repository statistics
    const totalStars = userData.repositories.nodes.reduce(
      (acc: number, repo: any) => acc + repo.stargazerCount,
      0
    );

    // Process programming language statistics
    const topLanguages = getTopLanguages(userData);

    // Calculate contribution streaks
    let currentStreak = 0;
    let maxStreak = 0;
    for (const day of contributionDays) {
      if (day.contributionCount > 0) {
        currentStreak++;
        maxStreak = Math.max(maxStreak, currentStreak);
      } else {
        currentStreak = 0;
      }
    }

    const totalCommits = contributionDays.reduce(
      (sum, day) => sum + day.contributionCount,
      0
    );

    // Prepare and return the final statistics
    const stats: GitHubStats = {
      longestStreak: maxStreak,
      totalCommits,
      commitRank: getCommitRank(totalCommits),
      calendarData: contributionDays,
      mostActiveDay: {
        name: WEEKDAY_NAMES[parseInt(mostActiveDay[0])],
        commits: Math.round(mostActiveDay[1] / (contributionDays.length / 7)), // Average per day
      },
      mostActiveMonth: {
        name: MONTH_NAMES[parseInt(mostActiveMonth[0]) - 1],
        commits: mostActiveMonth[1],
      },
      starsEarned: totalStars,
      topLanguages,
      repos: (userData.contributionsCollection.commitContributionsByRepository ?? [])
        .filter((item: any) => item?.repository && !item.repository.isPrivate)
        .map((item: any) => ({
          name: item.repository.name,
          owner: item.repository.owner?.login ?? "",
          commits: item.contributions?.totalCount ?? 0,
          language: item.repository.primaryLanguage?.name ?? null,
          description: item.repository.description ?? null,
          weeks: weeksOf(item.contributions?.nodes ?? [], year),
        }))
        .sort((a: any, b: any) => b.commits - a.commits)
        .slice(0, 9),
      year,
    };

    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    return res.status(200).json(stats);
  } catch (error: any) {
    console.error("Error fetching GitHub stats:", error);
    const message = String(error?.message ?? "");
    if (/rate limit/i.test(message)) {
      return res.status(429).json({ error: "GitHub has asked us to slow down. Give it a few minutes and try again." });
    }
    if (/could not resolve to a user/i.test(message)) {
      return res.status(404).json({ error: "There is no GitHub user by that name." });
    }
    if ([502, 503, 504].includes(error?.status) || /\b50[234]\b|timeout|timed out/i.test(message)) {
      return res.status(502).json({ error: "GitHub took too long to answer for this profile. Try again in a minute." });
    }
    return res.status(500).json({ error: message || "Failed to fetch GitHub statistics" });
  }
}

/** How long a saved answer is served as it is, and how long a stale one may still be served. */
const FRESH = 3 * 60 * 60 * 1000;
const KEEP = 14 * 24 * 60 * 60 * 1000;

type Row = { body: string; at: number };
type Store = {
  prepare: (sql: string) => { bind: (...values: unknown[]) => { first: <T>() => Promise<T | null>; run: () => Promise<unknown> } };
};

/** Asks GitHub, and hands back the status and body instead of sending them. */
async function ask(req: NextApiRequest): Promise<{ code: number; body: unknown }> {
  const out = { code: 200, body: undefined as unknown };
  const res = {
    setHeader: () => res,
    status: (code: number) => {
      out.code = code;
      return { json: (body: unknown) => void (out.body = body), end: () => undefined };
    },
  };
  await live(req, res as unknown as NextApiResponse);
  return out;
}

/**
 * The public endpoint. Answers are kept in the database, so a profile that has been looked up
 * before comes back at once: a recent answer is served as it is, an older one is served while a
 * new one is fetched behind it. Without a database it simply asks GitHub every time.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const username = (typeof req.query.username === "string" ? req.query.username : "").toLowerCase();
  const year = parseInt(typeof req.query.year === "string" ? req.query.year : String(YEAR), 10);
  if (year !== YEAR) return res.status(400).json({ error: `Only ${YEAR} is covered for now` });

  let db: Store | undefined;
  let later: ((work: Promise<unknown>) => void) | undefined;
  try {
    const { env, ctx } = getCloudflareContext();
    db = (env as { DB?: Store }).DB;
    later = ctx?.waitUntil?.bind(ctx);
  } catch {
    // not running on Cloudflare
  }

  const save = async (body: unknown) => {
    try {
      await db!
        .prepare("INSERT INTO snapshots (username, year, body, at) VALUES (?, ?, ?, ?) ON CONFLICT (username, year) DO UPDATE SET body = excluded.body, at = excluded.at")
        .bind(username, year, JSON.stringify(body), Date.now())
        .run();
    } catch {
      // a missed save only costs the next visitor a wait
    }
  };

  if (db && /^[a-z0-9-]{1,39}$/.test(username) && Number.isFinite(year)) {
    let row: Row | null = null;
    try {
      row = await db.prepare("SELECT body, at FROM snapshots WHERE username = ? AND year = ?").bind(username, year).first<Row>();
    } catch {
      row = null;
    }
    const age = row ? Date.now() - row.at : Infinity;
    // An empty year is never served from the saved copy: the person may have just made their
    // activity visible, and they should see it straight away.
    const empty = !!row && /"totalCommits":0[,}]/.test(row.body);
    if (row && age < KEEP && !empty) {
      if (age > FRESH) {
        const refresh = ask(req).then((next) => (next.code === 200 ? save(next.body) : undefined)).catch(() => undefined);
        if (later) later(refresh);
      }
      res.setHeader("Cache-Control", "public, max-age=300");
      res.setHeader("Content-Type", "application/json");
      return res.status(200).send(row.body);
    }
    const next = await ask(req);
    if (next.code === 200) {
      const saving = save(next.body);
      if (later) later(saving);
      else await saving;
      res.setHeader("Cache-Control", "public, max-age=300");
    }
    return res.status(next.code).json(next.body);
  }

  const next = await ask(req);
  return res.status(next.code).json(next.body);
}
