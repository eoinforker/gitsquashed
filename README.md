<p align="center"><img src="docs/mark.png" alt="The gitsquashed mark: a cream postage stamp on a dark tile, with a lowercase g and a pink full stop over drifting ribbons of colour" width="112"></p>

<h1 align="center">gitsquashed</h1>

<p align="center"><b>Your year on GitHub, squashed into a card.</b><br>Type a username. The year plays back as a short story, gets an unofficial job title, and leaves you with something to keep or post.</p>

<p align="center">
<a href="https://gitsquashed.com/">Site</a> ·
<a href="#what-you-get">What you get</a> ·
<a href="#how-it-works">How it works</a> ·
<a href="#what-is-kept">What is kept</a> ·
<a href="#working-on-it">Working on it</a>
</p>

<p align="center"><img src="docs/examples.jpg" alt="Three share images, one per person and colour. The contributor card for posva in violet, titled Perfect Attendance Prefect, with 4,278 contributions and a 103-day streak. The back of the card for mitchellh in green, with every day of the year as a square, 337 days shown up out of 337, and a stamp for each repository. The year for natemoo-re in blue, titled Daily Driver, with 3,849 contributions and a 27-day streak." width="900"></p>

<p align="center"><sub>Real 2026 numbers, as of 4 December, for <a href="https://github.com/posva">Eduardo San Martin Morote</a> (<a href="https://gitsquashed.com/posva">@posva</a>), <a href="https://github.com/mitchellh">Mitchell Hashimoto</a> (<a href="https://gitsquashed.com/mitchellh">@mitchellh</a>) and <a href="https://github.com/natemoo-re">Nate Moore</a> (<a href="https://gitsquashed.com/natemoo-re">@natemoo-re</a>). Profile pictures are their own.</sub></p>

## What it is

gitsquashed reads one person's public activity on GitHub for the year and turns it into three things: a tap-through story, a contributor card with two sides, and a picture of the whole year. Each can be saved as an image in three sizes and five colours.

It is **free**, with no sign-in and no account. It only reads what is already public on a GitHub profile, and it is open source under the MIT licence.

This repository is the whole product: the site, the API behind it and the code that draws every card.

Status, 4 December 2026: live at [gitsquashed.com](https://gitsquashed.com). It covers 2026 only for now.

## What you get

| | What it shows | Where |
|---|---|---|
| The story | The total, the biggest day, the longest streak, the languages, the repositories and the title, one slide at a time | Opens first on every profile. It can be skipped or replayed |
| The card | The profile photo, the unofficial title, contributions and longest streak | The front of the card |
| The back | Every day of the year as a square, days shown up, biggest day, streak, languages and four stamps | Tap the card to flip it |
| The year | The contribution calendar painted as ribbons, with four facts underneath | The third share design |
| Stamps | One for each repository pushed to, with a picture matched to its name | On the back and in the story |

Every share design comes as a story (1080 x 1920), a post (1080 x 1350) or a square (1080 x 1080), in `violet`, `pink`, `lime`, `sky` or `sun`. `/<username>` opens that person's year directly, so a link can be sent to someone with their own card waiting.

## How it works

- **The numbers.** One request to GitHub's GraphQL API returns the year's contribution calendar, the repositories committed to and their languages. Everything on a card is worked out from that response.
- **The title.** `src/lib/persona.ts` reads how the year actually went (weekends, streaks, one big month, one repository that took everything) and picks from a pool of titles for that pattern. The pick is fixed by the first weeks of the calendar, so it does not change every time you push.
- **The stamps.** Each repository's name and description are matched against several hundred keyword pictures. The picture sits over that repository's own year, painted from its weekly commits.
- **The year as a picture.** The calendar is painted as ribbons on a canvas: busy weeks glow and quiet ones stay dark. No two come out the same.
- **The images.** A share design is an ordinary part of the page. `src/lib/exportImage.ts` renders it to a PNG in the browser, so nothing is drawn on a server.
- **The rank line.** "Top X% of github" is an estimate from fixed thresholds on the year's total, not a comparison with other users, and the card says "roughly".

A profile's number here will often be lower than the one on its GitHub page. GitHub shows the last twelve months; gitsquashed counts from 1 January.

## What is kept

- **No account and no analytics script.** There is nothing to sign in to, and the only thing remembered in the browser is whether sound was switched off.
- **One row per event.** When a profile is squashed or a card is shared, the site writes one row to a D1 database (`events`): what happened, the GitHub username, the year, the visitor's country and the name of the site they came from. No IP address or other detail about the visitor is kept.
- **The last answer for each profile.** The same database keeps the most recent response for each username looked up (`snapshots`), so a repeat lookup returns at once and is refreshed in the background after three hours. All of it is public GitHub data.
- **The token stays on the server.** The GitHub token is a secret in the Worker. It is never sent to the browser and needs no scopes, because the site reads public data only.

## Working on it

```
src/pages/index.tsx          the home page
src/pages/[username].tsx     a profile: loading screen, story, then the card
src/pages/api/               stats (GitHub), avatar (the photo, same origin), event (the counter)
src/components/story/        the story
src/components/collect/      the contributor card, its back and the flip
src/components/card/         the share designs, the stamps and shared pieces
src/lib/                     the numbers, the titles, the sounds, the image export, the name
public/stamps/               the pictures the stamps choose from
docs/                        the README's images
```

**Run it.** Create a GitHub personal access token with every box left unticked, then:

```bash
echo "GITHUB_TOKEN=<your_token_here>" > .env.local
npm install
npm run dev
```

Open http://localhost:3000. Without a token the home page still shows an example card with made-up numbers.

**Deploy it.** The repo is set up for Cloudflare Workers (`wrangler.jsonc` and `open-next.config.ts`):

```bash
npm run deploy
npx wrangler secret put GITHUB_TOKEN
```

Or connect the repository under Workers & Pages in the Cloudflare dashboard, with `npm run build` as the build command and `npx wrangler deploy` as the deploy command, then add `GITHUB_TOKEN` as a secret in the Worker's settings.

**Before sharing your own copy widely:**

- Add a rate limiting rule for `/api/*` in the Cloudflare dashboard. Every new username costs one point of the token's hourly GitHub allowance (5,000), so an open endpoint can be run dry by a script.
- Create your own D1 database and put its id in `wrangler.jsonc`, or remove the binding. The site works the same without it.

## The API

```
GET /api/stats?username=<github-username>
```

Returns the year's totals, streaks, calendar, languages and repositories as JSON. `topLanguages` are the top three languages of the repositories committed to that year, weighted by commits. With fewer than three public commits they fall back to the main language of the user's repositories.

## The README badge

A small picture of your year for a profile README. Swap in your username:

```md
[![my 2026 on gitsquashed](https://gitsquashed.com/api/badge?username=YOUR-USERNAME)](https://gitsquashed.com/YOUR-USERNAME)
```

It shows the year's total and longest streak. Add `&title=1` to lead with the job title, and `&theme=pink`, `sun`, `sky` or `lime` for another colour. `&side=back` turns the card over: your four busiest repositories as their stamps, over the year as squares. Look your username up on the site once first, since the badge reads the saved copy of your year and never asks GitHub itself.

## The mark

A postage stamp: cream perforated paper around a dark field of drifting ribbons, with a lowercase g and a pink full stop. The stamps on every card are made the same way, so the icon, the cards and the site share one look.

## Credits and licence

MIT. See `LICENSE`. The licence asks that the copyright notice stays in any copy. If you build something on this, a link back to [gitsquashed.com](https://gitsquashed.com) is appreciated.

- The stats API began as the Git Wrapped API by gabriel-pineda, also MIT.
- The site is set in Allo by Josh Puckett, under the SIL Open Font License (`public/fonts/allo`).
- Keyword pictures on the stamps and the link glyphs are from [Phosphor Icons](https://github.com/phosphor-icons/core), under the MIT licence.
- The example cards at the top show public 2026 activity for [@posva](https://github.com/posva), [@mitchellh](https://github.com/mitchellh) and [@natemoo-re](https://github.com/natemoo-re). The profile pictures on them belong to each of them. If one is yours and you would rather it was not here, open an issue and it comes down.
- A few stamps use moving pictures from [ascii.rest](https://github.com/bas3line/ascii) by bas3line, under the MIT licence.

<p align="center"><sub>gitsquashed. Your year on GitHub, squashed.</sub></p>
