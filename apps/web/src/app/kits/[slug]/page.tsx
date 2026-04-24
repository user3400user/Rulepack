import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { createServiceClient, scoped, type Kit } from '@rulepack/db';

export const revalidate = 300;

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const kit = await fetchKit(slug);
  if (!kit) return { title: 'Kit not found' };

  return {
    title: `${kit.name} — Rulepack Kit`,
    description: kit.tagline ?? kit.description ?? 'Rulepack starter kit',
  };
}

export default async function KitPage({ params }: PageProps) {
  const { slug } = await params;
  const kit = await fetchKit(slug);
  if (!kit) notFound();

  const priceChf = (kit.price_chf / 100).toFixed(0);
  const originalChf = (kit.price_chf_display / 100).toFixed(0);
  const hasDiscount = kit.price_chf < kit.price_chf_display;

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <a href="/" className="font-mono text-sm text-muted-foreground hover:text-foreground">
        ← back
      </a>

      <div className="mt-8 flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{kit.name}</h1>
          {kit.tagline && (
            <p className="mt-2 max-w-md text-lg text-muted-foreground">{kit.tagline}</p>
          )}
        </div>
        <div className="text-right">
          <div className="font-mono text-3xl font-bold tabular-nums">CHF {priceChf}</div>
          {hasDiscount && (
            <div className="text-sm text-muted-foreground line-through">CHF {originalChf}</div>
          )}
          <a
            href={`/api/checkout/kit/${kit.slug}`}
            className="mt-3 inline-flex h-10 items-center rounded-md bg-foreground px-4 text-sm font-semibold text-background hover:opacity-90"
            data-plausible-event-name="checkout_start"
          >
            Get the kit
          </a>
        </div>
      </div>

      <section className="mt-12 space-y-4">
        <h2 className="font-mono text-sm uppercase tracking-wider text-muted-foreground">
          What&apos;s inside
        </h2>
        <p>{kit.description}</p>
        {kit.included_solutions.length > 0 && (
          <ul className="grid gap-2 sm:grid-cols-2">
            {kit.included_solutions.map((solutionId) => (
              <li key={solutionId} className="rounded-md border border-border bg-muted/30 px-3 py-2 font-mono text-xs">
                {solutionId}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12 space-y-4">
        <h2 className="font-mono text-sm uppercase tracking-wider text-muted-foreground">
          Install in one line
        </h2>
        <pre className="overflow-x-auto rounded bg-muted/50 p-3 font-mono text-xs">
          {`npx rulepack-cli@latest install ${kit.slug} --license <your-key>`}
        </pre>
      </section>

      <section className="mt-12 rounded-lg border border-border bg-muted/30 p-6">
        <h2 className="font-mono text-sm uppercase tracking-wider text-muted-foreground">
          Includes 30 days of Pro
        </h2>
        <p className="mt-2">
          Every kit purchase activates a 30-day Rulepack Pro trial — unlimited reviews with full fixes
          and access to the solution library. Cancel anytime; nothing auto-charges without reminder.
        </p>
      </section>

      <section className="mt-12 space-y-3 text-sm text-muted-foreground">
        <h2 className="font-mono text-sm uppercase tracking-wider">FAQ</h2>
        <details>
          <summary className="cursor-pointer py-2">Can I use the kit in commercial projects?</summary>
          <p className="ml-4">Yes. Commercial use in your own projects is included. Redistribution is not.</p>
        </details>
        <details>
          <summary className="cursor-pointer py-2">Do I get updates?</summary>
          <p className="ml-4">Lifetime minor and patch updates, no extra cost. Major versions ship as upgrades with a 50% rebate for existing owners.</p>
        </details>
        <details>
          <summary className="cursor-pointer py-2">Refund policy?</summary>
          <p className="ml-4">30-day money-back, no questions asked. See <a className="underline" href="/legal/refunds">refund policy</a>.</p>
        </details>
      </section>
    </main>
  );
}

async function fetchKit(slug: string): Promise<Kit | null> {
  if (!BRAND_ID) return null;
  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data } = await db
    .from('kits')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  return data ?? null;
}
