import type { GetServerSideProps } from "next";
import Card, { THEMES } from "@/components/Card";
import type { Stats } from "@/lib/stats";
import { YEAR } from "@/lib/brand";

/**
 * A working page: a pile of real card backs, with no names on them, for making pictures of the
 * site as a whole. ?n=42 sets how many.
 */
type Row = { body: string };
type Db = { prepare: (sql: string) => { bind: (...v: unknown[]) => { all: <T>() => Promise<{ results: T[] }> } } };

export const getServerSideProps: GetServerSideProps<{ years: Stats[] }> = async ({ query }) => {
  let years: Stats[] = [];
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = getCloudflareContext();
    const db = (env as { DB?: Db }).DB;
    const n = Math.min(60, Math.max(1, parseInt(String(query.n ?? "42"), 10) || 42));
    const found = await db
      ?.prepare(
        "SELECT body FROM snapshots WHERE year = ? AND json_extract(body,'$.totalCommits') >= 300 ORDER BY (unicode(substr(username,2,1)) * 31 + unicode(username) * 17 + length(username)) % 101 LIMIT ?"
      )
      .bind(YEAR, n)
      .all<Row>();
    years = (found?.results ?? []).map((r) => JSON.parse(r.body) as Stats);
  } catch {
    years = [];
  }
  return { props: { years } };
};

const W = 1080;
const H = 1920;
const SCALE = 0.34;

export default function Wall({ years }: { years: Stats[] }) {
  // the same pile every time: a small fixed sequence instead of Math.random
  let seed = 7;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const cols = 6;
  const rows = Math.ceil(years.length / cols);
  const placed = years.map((stats, i) => {
    const x = 90 + (i % cols) * 180 + (next() - 0.5) * 80;
    const y = 420 + Math.floor(i / cols) * (rows > 1 ? 1230 / (rows - 1) : 0) + (next() - 0.5) * 80;
    return { stats, x, y, turn: (next() - 0.5) * 28, theme: THEMES[Math.floor(next() * THEMES.length)], order: next() };
  });
  placed.sort((a, b) => a.order - b.order);
  return (
    <div id="wall" style={{ position: "relative", width: W, height: H, overflow: "hidden", background: "#0c0c0e" }}>
      <style>{`html,body{margin:0;background:#0c0c0e} #wall footer span{visibility:hidden}`}</style>
      {placed.map(({ stats, x, y, turn, theme }, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: x - (1080 * SCALE) / 2,
            top: y - (1350 * SCALE) / 2,
            width: 1080 * SCALE,
            height: 1350 * SCALE,
            transform: `rotate(${turn}deg)`,
            borderRadius: 22,
            overflow: "hidden",
            boxShadow: "0 18px 40px rgba(0,0,0,0.6)",
          }}
        >
          <div style={{ transform: `scale(${SCALE})`, transformOrigin: "top left", width: 1080, height: 1350 }}>
            <Card layout="back" stats={stats} username="" theme={theme} format="post" />
          </div>
        </div>
      ))}
      <div id="ready" style={{ position: "absolute", left: 0, top: 0, width: 1, height: 1, opacity: 0 }}>{years.length}</div>
    </div>
  );
}
