import type { NextApiRequest, NextApiResponse } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";

const KINDS = ["squash", "story_done", "share", "save", "copy", "link"];

/**
 * Notes that something happened: a profile was squashed, a card was shared. One row per event,
 * with the GitHub username, the visitor's country and no other detail about the visitor.
 * Nothing on the site depends on this, so every failure is swallowed.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).end();
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body ?? {};
    const kind = String(body.kind ?? "");
    const username = String(body.username ?? "").slice(0, 39);
    const year = Number.isInteger(body.year) ? body.year : null;
    const detail = body.detail ? String(body.detail).slice(0, 60) : null;
    if (!KINDS.includes(kind) || !/^[a-zA-Z0-9-]{1,39}$/.test(username)) return res.status(400).end();

    const { env, ctx, cf } = getCloudflareContext();
    const db = (env as { DB?: { prepare: (sql: string) => { bind: (...values: unknown[]) => { run: () => Promise<unknown> } } } }).DB;
    if (db) {
      const country = (cf as { country?: string } | undefined)?.country ?? null;
      const write = db
        .prepare("INSERT INTO events (kind, username, year, country, detail) VALUES (?, ?, ?, ?, ?)")
        .bind(kind, username, year, country, detail)
        .run()
        .catch(() => undefined);
      if (ctx?.waitUntil) ctx.waitUntil(write);
      else await write;
    }
  } catch {
    // counting is never worth an error
  }
  return res.status(204).end();
}
