# gitsquashed

Your year on GitHub, squashed into a card. Live at [gitsquashed.com](https://gitsquashed.com).

Type a username. The site plays the year back as a short story, gives it an unofficial job title, and leaves you with a card to keep or post. No sign-in, and it only reads public activity.

<p>
  <img src="docs/card.jpg" width="260" alt="The contributor card: a profile photo, the title Director of No Days Off, contributions and longest streak" />
  <img src="docs/back.jpg" width="260" alt="The back of the card: every day of the year as a square, the streaks, the languages and a stamp for each repository" />
  <img src="docs/year.jpg" width="260" alt="The year: the contribution calendar painted as ribbons behind a stamp of the profile photo, with four facts below" />
</p>

These are [@eoinforker](https://github.com/eoinforker)'s cards for 2026.

## What you get

- **A story first.** Every profile opens with a tap-through of the year: the total, the biggest day, the longest streak, the languages, the repositories. It can be skipped or replayed.
- **An unofficial title.** A job title worked out from how the year actually went: weekends, streaks, one big month, one repository that took everything.
- **A card with two sides.** The front carries the photo, the title and the headline numbers. The back shows every day as a square, with the details.
- **Stamps.** Each repository you pushed to gets a stamp. The picture is matched to words in the repository's name and description, and sits over that repository's own year.
- **The year as a picture.** The contribution calendar painted as ribbons: busy weeks pull the colour into rings, quiet ones leave it dark. No two come out the same.
- **Three designs, three sizes, five colours.** The card, the back and the year, each as a story (1080 x 1920), a post (1080 x 1350) or a square (1080 x 1080), in `violet`, `pink`, `lime`, `sky` or `sun`. Save, copy or share straight from a phone.
- **Share links.** `/<username>` opens that person's year directly.

The site covers 2026 only for now.

## Where the numbers come from

Everything on a card is calculated from the public contribution data GitHub returns for that username. The one exception is the "top X% of github" line, which is an estimate: it comes from fixed thresholds on the year's total, not from a comparison with other users, and the card says "roughly".

## Run it

1. Create a GitHub personal access token. It needs no scopes: the site reads public data only, so leave every box unticked.
2. Put it in a file named `.env.local`:

   ```bash
   GITHUB_TOKEN=<your_token_here>
   ```

3. Install and start:

   ```bash
   npm install
   npm run dev
   ```

Open http://localhost:3000. Without a token the home page still shows an example card with made-up numbers.

## Deploy to Cloudflare Workers

The repo is set up for Workers (`wrangler.jsonc` and `open-next.config.ts`).

From your machine:

```bash
npm run deploy
npx wrangler secret put GITHUB_TOKEN
```

Or connect the repository under Workers & Pages in the Cloudflare dashboard, with `npm run build` as the build command and `npx wrangler deploy` as the deploy command, then add `GITHUB_TOKEN` as a secret in the Worker's settings.

Before sharing your own copy widely:

- **Keep the token scopeless.** It is only ever a secret in the Worker. It is never sent to the browser and should never be committed.
- **Add a rate limiting rule** for `/api/*` in the Cloudflare dashboard. Every new username costs one point of the token's hourly GitHub allowance (5,000), so an unlimited endpoint can be run dry by a script.
- **Create your own D1 database** and put its id in `wrangler.jsonc`, or remove the binding. The site works the same without it.

## How it is put together

- `src/pages/index.tsx`: the home page.
- `src/pages/[username].tsx`: a profile, from the loading screen through the story to the card.
- `src/pages/api/stats.ts`: fetches a year from GitHub and keeps the answer.
- `src/pages/api/avatar.ts`: serves the profile photo from this origin, so a card can be saved as an image.
- `src/pages/api/event.ts`: the usage counter.
- `src/lib/stats.ts` and `src/lib/persona.ts`: the numbers, the facts and the unofficial title.
- `src/components/story/`: the story.
- `src/components/collect/` and `src/components/card/`: the card, its back, the stamps and the year.
- `src/lib/exportImage.ts`: turns a design into a PNG.
- `src/lib/brand.ts`: the name and the year, in one place.

## API

```
GET /api/stats?username=<github-username>
```

Returns the year's totals, streaks, calendar, languages and repositories as JSON. `topLanguages` are the top three languages of the repositories committed to that year, weighted by commits. With fewer than three public commits they fall back to the main language of the user's repositories.

## What is kept

When a profile is squashed or a card is shared, the site writes one row to a D1 database (`events`): what happened, the GitHub username, the year, and the visitor's country. No IP address or other detail about the visitor is kept.

The same database keeps the last answer for each profile looked up (`snapshots`), so a repeat lookup returns at once and is refreshed in the background after three hours. All of it is public GitHub data.

## Credits and licence

MIT. See `LICENSE`.

- The stats API began as the Git Wrapped API by gabriel-pineda, also MIT.
- The site is set in Allo by Josh Puckett, under the SIL Open Font License (`public/fonts/allo`).
- Keyword pictures on the stamps and the link glyphs are from [Phosphor Icons](https://github.com/phosphor-icons/core), under the MIT licence.
- A few stamps use moving pictures from [ascii.rest](https://github.com/bas3line/ascii) by bas3line, under the MIT licence.
