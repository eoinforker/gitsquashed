import type { GetStaticPaths, GetStaticProps } from "next";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { BRAND_PREFIX, BRAND_WORD } from "@/lib/brand";
import { GUIDES, Guide, guide } from "@/lib/guides";

export const getStaticPaths: GetStaticPaths = async () => ({ paths: GUIDES.map((g) => ({ params: { slug: g.slug } })), fallback: false });

export const getStaticProps: GetStaticProps<{ page: Guide }> = async ({ params }) => {
  const page = guide(String(params?.slug));
  return page ? { props: { page } } : { notFound: true };
};

/** One question, answered at the top and explained underneath. */
export default function GuidePage({ page }: { page: Guide }) {
  const router = useRouter();
  const [input, setInput] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const username = input.trim().replace(/^@/, "");
    if (username) router.push(`/${username}`);
  };
  const url = `https://gitsquashed.com/guides/${page.slug}`;
  const schema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      { "@type": "Question", name: page.ask, acceptedAnswer: { "@type": "Answer", text: page.answer } },
      ...page.parts.map((part) => ({ "@type": "Question", name: part.head, acceptedAnswer: { "@type": "Answer", text: part.say.join(" ") } })),
    ],
  });
  // Four other questions, taken in turn from the list so every page is linked from somewhere.
  const at = GUIDES.findIndex((g) => g.slug === page.slug);
  const others = [1, 2, 3, 4].map((step) => GUIDES[(at + step) % GUIDES.length]).filter((g) => g.slug !== page.slug);

  return (
    <>
      <Head>
        <title>{`${page.ask} · gitsquashed`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#151419" />
        <meta name="description" content={page.answer} />
        <link rel="canonical" href={url} />
        <meta property="og:title" content={page.ask} />
        <meta property="og:description" content={page.answer} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content="https://gitsquashed.com/og-card.jpg" />
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content="gitsquashed" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://gitsquashed.com/og-card.jpg" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schema }} />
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
            <h1 className="hm-head">{page.ask}</h1>
            <p className="gd-lead">{page.answer}</p>

            <form className="hm-form gd-form" onSubmit={submit}>
              <span className="pg-prefix">github.com/</span>
              <input className="pg-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="username" aria-label="GitHub username" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
              <button className="pg-btn" type="submit">
                squash it
              </button>
            </form>

            {page.parts.map((part) => (
              <section key={part.head}>
                <h2>{part.head}</h2>
                {part.say.map((line) => (
                  <p key={line}>{line}</p>
                ))}
                {part.code && (
                  <pre className="gd-code">
                    <code>{part.code}</code>
                  </pre>
                )}
              </section>
            ))}

            {page.sources && (
              <section>
                <h2>Where this comes from</h2>
                {page.sources.map((source) => (
                  <p key={source.url}>
                    <a className="pg-link" href={source.url}>
                      {source.name}
                    </a>
                  </p>
                ))}
              </section>
            )}

            <section>
              <h2>More questions</h2>
              {others.map((g) => (
                <p key={g.slug}>
                  <Link className="pg-link" href={`/guides/${g.slug}`}>
                    {g.ask}
                  </Link>
                </p>
              ))}
            </section>
          </article>
        </div>
      </main>
    </>
  );
}
