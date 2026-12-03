import { Arch, Grain, Wordmark } from "../parts";
import { RepoStamp } from "../Stamp";
import type { LayoutProps } from "../types";
import s from "./Sheet.module.css";

/** How many stamps across, how big, and how many fit, for each size. */
const GRID = {
  story: { across: 3, size: 290, count: 9 },
  post: { across: 3, size: 262, count: 6 },
  square: { across: 4, size: 214, count: 8 },
};
const TURNS = [-2.5, 2, -1.5, 2.5, -2, 1.5, -2.5, 2, -1];

/** The year's collection: one stamp per repository. */
export default function Sheet({ stats, username, avatarUrl, format = "post" }: LayoutProps) {
  const { across, size, count } = GRID[format];
  const repos = (stats.repos ?? []).slice(0, count);
  return (
    <div className={s.root} data-format={format}>
      <header className={s.head}>
        <div>
          <b>the {stats.year} collection</b>
          <span>one stamp per repo · face value in commits</span>
        </div>
        <Arch username={username} url={avatarUrl} size={format === "story" ? 150 : 120} />
      </header>
      <div className={s.grid} style={{ gridTemplateColumns: `repeat(${across}, ${size}px)` }}>
        {repos.map((repo, i) => (
          <div key={repo.owner + repo.name} style={{ transform: `rotate(${TURNS[i % TURNS.length]}deg)` }}>
            <RepoStamp repo={repo} year={stats.year} size={size} nth={i} sheet={username} />
          </div>
        ))}
        {repos.length === 0 && <p className={s.none}>no public repos this year. the stamps are still in the post.</p>}
      </div>
      <footer className={s.foot}>
        <Wordmark size={format === "story" ? 60 : 50} />
        <span>
          @{username} · {stats.year}
        </span>
      </footer>
      <Grain dark />
    </div>
  );
}
