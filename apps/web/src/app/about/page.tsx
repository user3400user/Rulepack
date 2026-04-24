import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/json-ld';
import { pageMetadata, breadcrumbSchema, faqSchema } from '@/lib/seo';

const VALUES = [
  {
    title: 'Utility over personality',
    body: 'No founder-face, no personal Twitter. Rulepack is evaluated on whether it catches real issues in your setup — not on who built it.',
  },
  {
    title: 'Honest defaults',
    body: 'We don\'t hide the free tier behind a credit-card wall. We don\'t use dunning chains when you cancel. We don\'t auto-bill without consent.',
  },
  {
    title: 'Small footprint',
    body: 'Every kit is under 50 files. The CLI is under 2MB. The review engine runs in 60 seconds. We resist the urge to add features that aren\'t earned.',
  },
  {
    title: 'Your code stays yours',
    body: 'Uploaded code is hard-deleted after 7 days. Zero-retention API terms with Anthropic. Never trained on. Content opt-in is off by default.',
  },
];

const FAQ = [
  {
    q: 'Is Rulepack affiliated with Anthropic?',
    a: 'No. Rulepack is an independent project. Claude, Claude Code, and related marks are trademarks of Anthropic, PBC.',
  },
  {
    q: 'Why is the brand faceless?',
    a: 'The person behind Rulepack runs a separate consulting business and prefers not to blend the two. It\'s a deliberate choice, not a hiding tactic — contact info and company details are on the impressum.',
  },
  {
    q: 'Where is Rulepack based?',
    a: 'Rulepack is a Swiss-registered indie project. Hosting is EU-region (Supabase Frankfurt) for DSGVO-friendliness. Payments run through Lemon Squeezy as merchant-of-record.',
  },
  {
    q: 'How do you make money?',
    a: 'Two things: one-time kit sales (CHF 49 / 89) and the Pro subscription (CHF 29/mo). That\'s it. No ads, no data sales, no partner-kickbacks in the rubric.',
  },
];

export const metadata: Metadata = pageMetadata({
  title: 'About Rulepack',
  description: 'An independent Claude Code setup-review tool. Built faceless on purpose — you evaluate the product, not the founder.',
  path: '/about',
});

export default function AboutPage() {
  return (
    <>
      <JsonLd
        schema={[
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'About', path: '/about' },
          ]),
          faqSchema(FAQ),
        ]}
      />

      <main className="mx-auto max-w-3xl px-6 py-16">
        <Link
          href="/"
          className="font-mono text-sm text-muted-foreground transition hover:text-foreground"
        >
          ← back
        </Link>

        <header className="mt-8">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            About
          </p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight">
            An independent tool for Claude Code setups.
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            Rulepack reviews your <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-base">.claude/</code> directory
            against 50 checks in 8 categories, gives you the top 3 fixes free, and sells opinionated
            kits for common pain points.
          </p>
        </header>

        <section className="mt-12" aria-labelledby="what-we-do">
          <h2 id="what-we-do" className="text-xl font-semibold">
            What we actually do
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <MiniStat value="50" label="Rubric checks" />
            <MiniStat value="8" label="Categories" />
            <MiniStat value="~60s" label="Per review" />
          </div>
          <p className="mt-6 text-muted-foreground">
            The review engine uses three model passes (Haiku for inventory, Sonnet for rubric,
            Opus for ranking). Every finding carries a verbatim evidence snippet from your code —
            if we can&apos;t cite it, we don&apos;t surface it. That rule alone kills 60% of
            hallucinations in our internal test set.
          </p>
        </section>

        <section className="mt-16" aria-labelledby="values">
          <h2 id="values" className="text-xl font-semibold">
            How we work
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {VALUES.map((v) => (
              <li key={v.title} className="rounded-lg border border-border bg-background p-5">
                <h3 className="text-base font-semibold">{v.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{v.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-16" aria-labelledby="the-faceless-question">
          <h2 id="the-faceless-question" className="text-xl font-semibold">
            The faceless question
          </h2>
          <p className="mt-3 text-muted-foreground">
            Rulepack is built by an indie developer who runs a separate consulting business for
            Swiss SMEs. The two don&apos;t mix: the consulting side is relationship-first, this one
            is product-first. There&apos;s no founder-face on X, no personal brand stitched to the
            product. Contact info, company registration, and tax number live on the{' '}
            <Link href="/legal/impressum" className="underline hover:text-foreground">
              impressum
            </Link>{' '}
            — everything you&apos;d need for legal or business purposes.
          </p>
          <p className="mt-3 text-muted-foreground">
            Practical consequence: when you evaluate Rulepack, you evaluate the product. Not a
            personality, not a community, not a newsletter. The rubric is public, the free tier is
            un-gated, the source-of-truth for every fix is on{' '}
            <Link href="/fixes" className="underline hover:text-foreground">
              /fixes
            </Link>
            .
          </p>
        </section>

        <section className="mt-16" aria-labelledby="privacy">
          <h2 id="privacy" className="text-xl font-semibold">
            How we handle your code
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-3">
              <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground" />
              <span>
                <strong className="text-foreground">Uploaded code lives 7 days, then is deleted.</strong>{' '}
                Hard delete, not soft delete — your code is gone.
              </span>
            </li>
            <li className="flex gap-3">
              <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground" />
              <span>
                <strong className="text-foreground">Zero-retention Anthropic API.</strong> Your code
                goes through Anthropic&apos;s API under their commercial zero-retention terms —
                they do not train on it.
              </span>
            </li>
            <li className="flex gap-3">
              <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground" />
              <span>
                <strong className="text-foreground">No third-party leaks.</strong> We don&apos;t
                send your code to OpenAI, Cohere, or any other LLM provider. The pipeline is
                Anthropic + our own servers, end of.
              </span>
            </li>
            <li className="flex gap-3">
              <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground" />
              <span>
                <strong className="text-foreground">Opt-in for content use.</strong> If you
                explicitly opt in, we may use anonymized, redacted finding patterns in educational
                content. You can delete anything we&apos;ve published within 24h via{' '}
                <a
                  href="mailto:content-delete@rulepack.io"
                  className="underline hover:text-foreground"
                >
                  content-delete@rulepack.io
                </a>
                .
              </span>
            </li>
          </ul>
        </section>

        <section className="mt-16" aria-labelledby="faq">
          <h2 id="faq" className="text-xl font-semibold">
            FAQ
          </h2>
          <dl className="mt-6 space-y-2">
            {FAQ.map(({ q, a }) => (
              <details
                key={q}
                className="group rounded-lg border border-border bg-muted/20 p-4 transition hover:bg-muted/30 [&>summary::-webkit-details-marker]:hidden"
              >
                <summary className="cursor-pointer select-none text-sm font-medium">
                  <span className="mr-2 inline-block font-mono text-xs text-muted-foreground transition group-open:rotate-90">
                    ▶
                  </span>
                  {q}
                </summary>
                <p className="mt-3 text-sm text-muted-foreground">{a}</p>
              </details>
            ))}
          </dl>
        </section>

        <section className="mt-16 rounded-lg border border-border bg-muted/20 p-6 text-center">
          <p className="text-sm text-muted-foreground">
            Questions we didn&apos;t answer?{' '}
            <a
              href="mailto:hello@rulepack.io"
              className="font-medium text-foreground underline hover:opacity-70"
            >
              hello@rulepack.io
            </a>
          </p>
        </section>
      </main>
    </>
  );
}

function MiniStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg border border-border bg-muted/20 p-4 text-center">
      <p className="font-mono text-3xl tabular-nums">{value}</p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        {label}
      </p>
    </div>
  );
}
