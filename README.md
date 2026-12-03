# gitsquashed

Your year on GitHub, squashed into one card.

Type a username and gitsquashed turns the year's contribution graph into a share card: the totals, the streaks, the busiest day, the languages, an unofficial job title, and a few dry facts. Pick a layout and a colour, then save a 1080 x 1350 image for LinkedIn, Instagram or anywhere else.

## Examples

These are [@eoinforker](https://github.com/eoinforker)'s cards for 2026.

<p>
  <img src="docs/finale.jpg" width="270" alt="Finale card: the year drawn as a disc, with top languages, busiest months, contributions and longest streak" />
  <img src="docs/tiles.jpg" width="270" alt="Tiles card: cut-paper stickers led by an unofficial title" />
  <img src="docs/torn.jpg" width="270" alt="Torn card: large serif numbers above a torn sheet of facts" />
</p>
<p>
  <img src="docs/ribbon.jpg" width="270" alt="Ribbon card: a striped ribbon looping around the avatar, headlined by the biggest day" />
  <img src="docs/deadpan.jpg" width="270" alt="Deadpan card: one large number and three dry facts" />
  <img src="docs/melt.jpg" width="270" alt="Melt card: the contribution year painted as glowing ribbons behind the profile stamp" />
</p>

## What you get

- **Six layouts.** `finale`, `melt`, `torn`, `tiles`, `ribbon` and `deadpan`.
- **A story first.** Every profile opens with a short tap-through story of the year before the card. It can be skipped or replayed.
- **An unofficial title.** Each year gets a job title worked out from how it actually went: weekends, streaks, comebacks, one big month.
- **Code twins.** Add a second username to get a card for the pair, with a score for how alike the two years were.
- **Share links.** `/<username>` opens that person's year directly. Add `?year=2025` for an earlier one.
- **Three sizes.** Story (1080 x 1920, the default), post (1080 x 1350) and square (1080 x 1080). Save, copy or share straight from a phone.
- **Five colours.** `violet`, `pink`, `lime`, `sky` and `sun`.
- **Your picture.** The profile photo sits at the centre of the finale and ribbon cards, and as a postage stamp on the others.
- **Art made from your data.** The disc on the finale card has one spoke per week and one ring per weekday, brighter where more happened.
- **An unofficial title.** Worked out from when and how you commit, for example "Weekend Shift Supervisor".
- **Honest numbers.** Every figure and every line of copy is calculated from your own GitHub data. Nothing is compared against other users.

## Run it

1. Create a GitHub personal access token (classic) with `read:user` and `public_repo`.
2. Put it in a file named `.env.local`:

   ```bash
   GITHUB_TOKEN=ghp_<your_token_here>
   ```

3. Install and start:

   ```bash
   npm install
   npm run dev
   ```

Open http://localhost:3000. Without a token the page still shows an example card with made-up numbers.

## Deploy to Cloudflare Workers

The repo is already set up for Workers (`wrangler.jsonc` and `open-next.config.ts`).

From your machine:

```bash
npm run deploy
npx wrangler secret put GITHUB_TOKEN
```

Or connect the repository under Workers & Pages in the Cloudflare dashboard, with `npx opennextjs-cloudflare build` as the build command and `npx wrangler deploy` as the deploy command, then add `GITHUB_TOKEN` as a secret in the Worker's settings.

Every lookup uses the token's rate limit. Responses are cached for an hour.

## How it is put together

- `src/pages/api/stats.ts`: fetches a user's year from GitHub.
- `src/lib/stats.ts`: the numbers, facts and unofficial title worked out from that response.
- `src/components/card/layouts/`: one file and one stylesheet per layout.
- `src/components/card/parts.tsx`: shared pieces (torn paper, tape, cut-paper shapes, grain, the stamp).
- `src/styles/card.css`: colours and type shared by every layout.
- `src/lib/brand.ts`: the name, in one place.
- `/preview/<layout>`: one layout at full size with example numbers. Add `?theme=pink` for a colour and `?stress=1` for a long name and big numbers.

## API

```
GET /api/stats?username=<github-username>&year=<year>
```

- `year` is optional and defaults to the current year. Every number is for that year only.
- `topLanguages` are the top 3 languages of the repositories committed to that year, weighted by commits. With fewer than 3 public commits they fall back to the main language of the user's repositories.

## Licence

MIT. The stats API began as the Git Wrapped API by gabriel-pineda, also MIT. See `LICENSE`.
