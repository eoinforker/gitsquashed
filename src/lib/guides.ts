import { YEAR } from "./brand";

/** One page per question, titled as the question and answered in its first lines. */
export interface Guide {
  slug: string;
  /** The question, as someone would type it. */
  ask: string;
  /** The answer, in two sentences. */
  answer: string;
  parts: { head: string; say: string[]; code?: string }[];
  sources?: { name: string; url: string }[];
}

const DOCS = {
  name: "GitHub Docs: profile contributions reference",
  url: "https://docs.github.com/en/account-and-profile/reference/profile-contributions-reference",
};

export const GUIDES: Guide[] = [
  {
    slug: `github-wrapped-${YEAR}`,
    ask: `How do I get a GitHub Wrapped for ${YEAR}?`,
    answer: `Go to gitsquashed.com, type your GitHub username and press "squash it". About a minute later you have your ${YEAR} as a short story, an unofficial job title and a card you can save or post, free and with nothing to sign in to.`,
    parts: [
      {
        head: "What you get",
        say: [
          "Your total contributions for the year, your longest streak, your biggest single day, how many days you showed up, your three most used languages, and a stamp for each repository you pushed to most.",
          "You also get an unofficial job title worked out from how the year went. Someone who commits mostly on Saturdays and Sundays might be a Weekend Shift Supervisor. Someone who barely missed a day might be a Calendar Completionist.",
        ],
      },
      {
        head: "How to share it",
        say: [
          "There are three designs: the contributor card, the back of the card with every day as a square, and a picture of the whole year painted from the contribution calendar. Each saves as an image sized for a story (1080 x 1920), a post (1080 x 1350) or a square (1080 x 1080), in five colours.",
          "To send a friend their own year, put their username in the link: gitsquashed.com/their-username.",
        ],
      },
      {
        head: "What it does not do",
        say: [
          `It covers ${YEAR} only, and it counts from 1 January, so the total is lower than the rolling twelve-month number on your GitHub profile.`,
          "It reads public activity only. If most of your work is in private repositories, either turn on \"Include private contributions on my profile\" in your GitHub settings, or use a tool that signs in with your GitHub account, which can read private work directly.",
          "The \"top X% of github\" line is a rough estimate from your total, not a ranking against other people.",
        ],
      },
      {
        head: "Your GitHub stats for the year, by any name",
        say: [
          `GitHub Wrapped, Git Wrapped, a GitHub year in review and GitHub yearly stats all mean the same thing: your contributions for one calendar year, added up and made into something you can look at. gitsquashed gives you those stats for ${YEAR}.`,
          "If you only want the numbers, they are all on the back of the card: total contributions, days you showed up, your biggest day, your longest streak and your top languages.",
        ],
      },
      {
        head: "Other ways to look back on your year",
        say: [
          "Your GitHub profile already has the raw material: pick a year in the list beside the contribution graph to see that year's squares and activity. gitsquashed is for when you want that as something to post.",
        ],
      },
      {
        head: "Who makes it",
        say: ["gitsquashed is an independent side project by Eoin Forker. It is not made by or affiliated with GitHub."],
      },
    ],
  },
  {
    slug: `which-github-wrapped-${YEAR}`,
    ask: `Which GitHub Wrapped should I use in ${YEAR}?`,
    answer: `It depends on what you want to end up with. For a card to post, with an unofficial job title and no sign-in, use gitsquashed. For a video, a friend comparison or private repositories, one of the other tools below fits better.`,
    parts: [
      {
        head: "If you want a card to post",
        say: [
          "gitsquashed is built around the card. You type a username and get a contributor card with two sides, an unofficial job title worked out from how your year went, a stamp for each repository you pushed to, and a picture of the whole year painted from your contribution calendar.",
          "Each saves as an image for a story, a post or a square, in five colours. There is nothing to sign in to, it is free with no paid plan, and the code is open source under the MIT licence.",
          "What sets it apart is the job title and the card with a front and a back.",
        ],
      },
      {
        head: "If you want something else",
        say: [
          "To put your year next to a friend's: GitHub Wrapped at git-wrapped.com plays the year as a story and has a side-by-side comparison.",
          "To get a video: GitHub Unwrapped makes a short video of your year. Check which year it currently covers before you share it.",
          "To include private repositories without handing over wide access: Git Rewind uses a read-only GitHub App and lets you pick which repositories it can see.",
          "To see where you rank among other people who made one: Yearcap shows a rank against its own users.",
        ],
      },
      {
        head: "How to choose quickly",
        say: [
          "No sign-in and public activity only: gitsquashed or git-wrapped.com.",
          "Private work counted: a tool that signs in, such as Git Rewind, or turn on \"Include private contributions on my profile\" in your GitHub settings first.",
          `This page was last checked on 6 December ${YEAR}. These tools change every December, so look at each site before you rely on a detail here.`,
        ],
      },
      {
        head: "Who wrote this",
        say: ["This page is written by the maker of gitsquashed, so read it with that in mind. gitsquashed is an independent side project by Eoin Forker and is not affiliated with GitHub or with any other tool named here."],
      },
    ],
    sources: [
      { name: "GitHub Wrapped (git-wrapped.com)", url: "https://git-wrapped.com/" },
      { name: "GitHub Unwrapped", url: "https://www.githubunwrapped.com/" },
      { name: "Git Rewind", url: "https://git-rewind.dev/" },
      { name: "Yearcap", url: "https://yearcap.co/guides/github-year-in-review" },
    ],
  },
  {
    slug: "share-github-stats-on-linkedin",
    ask: "How do I share my GitHub stats on LinkedIn?",
    answer: "Make a card of your year on gitsquashed.com, save it as an image and attach it to a LinkedIn post. It takes about a minute and there is nothing to sign in to.",
    parts: [
      {
        head: "Steps",
        say: [
          "Go to gitsquashed.com and type your GitHub username.",
          "Let the story play, or skip it. At the end you get your contributor card, the back of the card and a picture of your year.",
          "Pick the post size (1080 x 1350), a tall shape that fills more of the LinkedIn feed, and save the image.",
          "Start a LinkedIn post, attach the image and write a line about your year. Two images side by side, the card and its back, also work well.",
        ],
      },
      {
        head: "What the card says about you",
        say: [
          `Your total contributions for ${YEAR}, your longest streak, your top languages and an unofficial job title worked out from how the year went.`,
          "It only reads public activity. If your work is mostly private, turn on \"Include private contributions on my profile\" in your GitHub settings first so the total reflects it.",
        ],
      },
    ],
  },
  {
    slug: "github-contributions-instagram-story",
    ask: "How do I make an Instagram story from my GitHub contributions?",
    answer: "Type your GitHub username into gitsquashed.com and save the card in story size (1080 x 1920). It is already the right shape for an Instagram story, in five colours.",
    parts: [
      {
        head: "Steps",
        say: [
          "Open gitsquashed.com on your phone and enter your username.",
          "At the end of the story, choose one of the three designs: the contributor card, the back of the card with every day of the year as a square, or the year painted as ribbons.",
          "Choose a colour, keep the size on story, and save the image to your photos.",
          "Open Instagram, start a story and pick the image. Nothing needs cropping.",
        ],
      },
      {
        head: "Sending a friend theirs",
        say: ["Put their username in the link, gitsquashed.com/their-username, and send it. Their year plays when they open it."],
      },
    ],
  },
  {
    slug: "what-percentile-of-github-users-am-i",
    ask: "What percentile of GitHub users am I?",
    answer: "GitHub does not publish a percentile for individual users, so any figure is an estimate. gitsquashed.com gives a rough \"top X%\" from your total contributions this year.",
    parts: [
      {
        head: "What the estimate is",
        say: [
          "The card shows a band such as \"Top 5%-10%\" or \"Top 1%-3%\". It comes from your total for the year set against how active GitHub accounts are overall.",
          "It is not a ranking against other people who have used gitsquashed, and it is not an official GitHub number. Treat it as a rough guide.",
        ],
      },
      {
        head: "Why a real percentile is hard",
        say: [
          "Most GitHub accounts make few or no public contributions in a year, so even a modest total sits well inside the upper part of the range.",
          "Private work is not counted unless you have turned on \"Include private contributions on my profile\", so two people doing the same amount can show very different totals.",
        ],
      },
    ],
  },
  {
    slug: "github-year-readme-badge",
    ask: "How do I show my GitHub year on my profile README?",
    answer: "Look your username up on gitsquashed.com once, then paste one line of Markdown into your profile README. It shows your total contributions and longest streak for the year, and links to your card.",
    parts: [
      {
        head: "The line to paste",
        say: ["Swap in your username in both places."],
        code: "[![my 2026 on gitsquashed](https://gitsquashed.com/api/badge?username=YOUR-USERNAME)](https://gitsquashed.com/YOUR-USERNAME)",
      },
      {
        head: "With your job title",
        say: ["Add &title=1 to the picture's address and the badge leads with your unofficial job title, with the numbers underneath."],
        code: "https://gitsquashed.com/api/badge?username=YOUR-USERNAME&title=1",
      },
      {
        head: "Colours",
        say: ["The badge comes in the same five colours as the cards. Add &theme=pink, sun, sky or lime to the picture's address. Without it the badge is violet."],
        code: "https://gitsquashed.com/api/badge?username=YOUR-USERNAME&theme=pink",
      },
      {
        head: "Why it might show a plain badge",
        say: [
          "The badge reads the saved copy of your year and never asks GitHub itself. If nobody has looked your username up yet, it says \"See the year on gitsquashed\". Open gitsquashed.com/your-username once and it fills in.",
          "GitHub keeps its own copy of pictures in a README, so a change can take a few hours to show on your profile.",
        ],
      },
    ],
  },
  {
    slug: "what-counts-as-a-github-contribution",
    ask: "What counts as a contribution on GitHub?",
    answer:
      "Creating or forking a repository always counts. Commits, issues, pull requests, pull request reviews and discussions count when they meet GitHub's conditions, the main one being that they happen in a standalone repository and not in a fork.",
    parts: [
      {
        head: "When a commit counts",
        say: [
          "All three of these must be true: the email address on the commit is linked to your GitHub account, the commit is in a standalone repository and not a fork, and it is on the repository's default branch or its gh-pages branch.",
          "On top of that, at least one of these must be true: you are a collaborator on the repository or a member of the organisation that owns it, you have forked it, or you have opened a pull request or an issue in it.",
        ],
      },
      {
        head: "Why a commit you made is missing",
        say: [
          "The usual causes are a commit email that is not linked to your account, work that is still on a feature branch and has not been merged into the default branch, and commits made in a fork that have not been merged upstream.",
        ],
        code: "git log -1 --format='%ae'    # the email on your last commit",
      },
      {
        head: "Issues, pull requests and discussions",
        say: ["These count only when they are opened in a standalone repository, not a fork. GitHub also limits how many of them it displays, so the graph may not show every one."],
      },
      {
        head: "Private work",
        say: [
          "If you choose to show private contributions on your profile, other people see how many contributions you made each day and nothing else: no repository names and no details.",
          "gitsquashed reads the same public calendar, so it follows that setting. With it off, private work is not counted.",
        ],
      },
    ],
    sources: [DOCS],
  },
  {
    slug: "why-is-my-github-contribution-count-different",
    ask: "Why is my GitHub contribution count different in different places?",
    answer:
      "Most often because the two numbers cover different periods: your profile's headline counts the last twelve months, while a year view or a year-in-review tool counts a calendar year. Private contributions, unmerged branches, forks and time zones explain most of the rest.",
    parts: [
      {
        head: "The last twelve months and the calendar year",
        say: [
          `The number at the top of your contribution graph covers the past year up to today. In December that still includes most of last December. Pick ${YEAR} in the year list beside the graph and you get the calendar year, which is what gitsquashed counts.`,
        ],
      },
      {
        head: "Private contributions",
        say: [
          "When you look at your own profile while signed in, you see your private work. Other people, and tools that read your public profile, only see it if you have turned on \"Include private contributions on my profile\". If your profile is set to private, they see no activity at all.",
        ],
      },
      {
        head: "Branches and forks",
        say: ["Commits count once they are on a repository's default branch. Work on a branch that has not been merged, or in a fork that has not been merged upstream, is not counted yet. Once merged, it usually appears on the day it was written."],
      },
      {
        head: "Time zones",
        say: ["A commit lands on the day given by the time zone in the commit itself. Issues and pull requests opened on the website use your browser's time zone. A late-night commit can sit on a different day than you expect."],
      },
      {
        head: "Commits are not contributions",
        say: ["A count of commits from git will not match your contribution total. Contributions also include issues, pull requests, reviews and new repositories, and they leave out commits that do not meet GitHub's conditions."],
      },
    ],
    sources: [DOCS],
  },
  {
    slug: "how-many-commits-did-i-make-this-year",
    ask: "How do I see how many commits I made this year?",
    answer: `For one repository, ask git: the command below counts your commits since 1 January. For everything you did on GitHub in ${YEAR}, pick the year beside the contribution graph on your profile, or type your username into gitsquashed.com to get the total with your streaks and busiest days.`,
    parts: [
      {
        head: "In one repository, with git",
        say: ["Run this inside the repository. Swap in the email you commit with."],
        code: `git rev-list --count --since="${YEAR}-01-01" --author="you@example.com" HEAD`,
      },
      {
        head: "Everyone in a repository, ranked",
        say: ["This lists each author with their number of commits since the start of the year."],
        code: `git shortlog -sn --since="${YEAR}-01-01"`,
      },
      {
        head: "Across all of GitHub",
        say: [
          `On your profile, choose ${YEAR} in the year list beside the contribution graph. The heading gives your contributions for that year, which include commits, pull requests, issues and reviews.`,
          "gitsquashed reads that same calendar and adds what the profile does not show at a glance: your longest streak, your biggest day, how many days you showed up, and the repositories you committed to most.",
        ],
      },
      {
        head: "What each number means",
        say: ["The git commands count commits in one repository, on the branch you are on. The GitHub number counts contributions across every public repository, on default branches only. They answer different questions, so they will not match."],
      },
    ],
  },
];

export const guide = (slug: string) => GUIDES.find((g) => g.slug === slug);
