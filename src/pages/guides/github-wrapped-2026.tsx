import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { BRAND_PREFIX, BRAND_WORD, YEAR } from "@/lib/brand";

const TITLE = `GitHub Wrapped ${YEAR}: how to see your year in review`;
const ABOUT = `How to get a GitHub Wrapped for ${YEAR}: what counts as a contribution, why your total differs from your profile, and how to turn your year into a card with gitsquashed. Free, no sign-in.`;

/** Each part is a question someone types into a search box or asks an assistant, answered first and explained after. */
const PARTS: { ask: string; say: string[] }[] = [
  {
    ask: `How do I get a GitHub Wrapped for ${YEAR}?`,
    say: [
      `Go to gitsquashed.com, type your GitHub username and press "squash it". About a minute later you have your ${YEAR} as a short story and a card you can save or post. It is free, and there is nothing to sign in to.`,
      "You can also go straight to gitsquashed.com/your-username, which is the link to send a friend with their name already in it.",
    ],
  },
  {
    ask: "What does it show?",
    say: [
      "Your total contributions for the year, your longest streak, your biggest single day, how many days you showed up, your three most used languages, and the repositories you pushed to most.",
      "It also gives you an unofficial job title worked out from how your year went. Someone who commits mostly on Saturdays and Sundays might be a Weekend Shift Supervisor. Someone who barely missed a day might be a Calendar Completionist.",
    ],
  },
  {
    ask: "What counts as a contribution on GitHub?",
    say: [
      "GitHub counts commits to a repository's default branch, pull requests and issues you open, and reviews you leave on pull requests. Commits only count when the email on them is linked to your account, and commits in a fork do not count until they are merged upstream.",
      "gitsquashed uses the same public contribution calendar that draws the green squares on your profile, so the two agree day for day.",
    ],
  },
  {
    ask: "Why is my total lower than the number on my GitHub profile?",
    say: [
      `Your profile shows the last twelve months, which today still includes most of last December. gitsquashed counts the calendar year, from 1 January ${YEAR} to today. Pick "${YEAR}" in the year list on your profile and the two numbers should line up.`,
    ],
  },
  {
    ask: "Does it read my private repositories?",
    say: [
      "No. It only reads what is public on your profile, and it never asks for access to your account. Repositories that are private do not appear as stamps.",
    ],
  },
  {
    ask: "How do I share it?",
    say: [
      "There are three designs: the contributor card, the back of the card with every day as a square, and a picture of your whole year painted from the contribution calendar. Each one saves as an image sized for a story (1080 x 1920), a post (1080 x 1350) or a square (1080 x 1080), in five colours.",
    ],
  },
  {
    ask: "Who makes it?",
    say: ["gitsquashed is an independent side project by Eoin Forker. It is not made by or affiliated with GitHub."],
  },
];

const SCHEMA = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: PARTS.map(({ ask, say }) => ({ "@type": "Question", name: ask, acceptedAnswer: { "@type": "Answer", text: say.join(" ") } })),
});

export default function Guide() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const username = input.trim().replace(/^@/, "");
    if (username) router.push(`/${username}`);
  };

  return (
    <>
      <Head>
        <title>{`${TITLE} · gitsquashed`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#151419" />
        <meta name="description" content={ABOUT} />
        <link rel="canonical" href={`https://gitsquashed.com/guides/github-wrapped-${YEAR}`} />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={ABOUT} />
        <meta property="og:image" content="https://gitsquashed.com/og-card.jpg" />
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content="gitsquashed" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://gitsquashed.com/og-card.jpg" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SCHEMA }} />
      </Head>
      <main className="hm gd">
        <div className="hm-wrap">
          <div className="pg-bar gd-bar">
            <Link href="/" className="pg-mark">
              <span>{BRAND_PREFIX}</span>
              {BRAND_WORD}
              <i>.</i>
            </Link>
            <Link href="/" className="pg-link">
              squash a year
            </Link>
          </div>

          <article className="gd-body">
            <h1 className="hm-head">GitHub Wrapped {YEAR}, and how to get yours.</h1>
            <p className="gd-lead">
              gitsquashed is a free GitHub Wrapped for {YEAR}. Type a GitHub username and it turns the year&rsquo;s public contributions into a short story, an unofficial job title and a card
              you can post. This page answers the questions people ask about it.
            </p>

            <form className="hm-form gd-form" onSubmit={submit}>
              <span className="pg-prefix">github.com/</span>
              <input className="pg-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="username" aria-label="GitHub username" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
              <button className="pg-btn" type="submit">
                squash it
              </button>
            </form>

            {PARTS.map(({ ask, say }) => (
              <section key={ask}>
                <h2>{ask}</h2>
                {say.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </section>
            ))}
          </article>
        </div>
      </main>
    </>
  );
}
