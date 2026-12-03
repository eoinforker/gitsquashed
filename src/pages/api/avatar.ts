import type { NextApiRequest, NextApiResponse } from "next";

/** Serves a GitHub avatar from this origin so the card can be saved as an image. */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const username = typeof req.query.username === "string" ? req.query.username : "";
  if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
    return res.status(400).send("Bad username");
  }
  const upstream = await fetch(`https://github.com/${username}.png?size=460`);
  if (!upstream.ok) {
    return res.status(404).send("Not found");
  }
  res.setHeader("Content-Type", upstream.headers.get("content-type") || "image/png");
  res.setHeader("Cache-Control", "public, max-age=86400");
  return res.status(200).send(Buffer.from(await upstream.arrayBuffer()));
}
