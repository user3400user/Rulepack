import Link from 'next/link';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Not found',
  description: 'The page you asked for does not exist.',
  path: '/404',
  noindex: true,
});

const SUGGESTIONS = [
  { href: '/', label: 'Home', hint: 'Rulepack landing' },
  { href: '/review', label: 'Run free review', hint: 'Top 3 fixes free' },
  { href: '/fixes', label: 'The 50 checks we run', hint: 'Every rubric check' },
  { href: '/blog', label: 'Blog', hint: 'Case studies and patterns' },
  { href: '/quiz', label: 'Find your fit', hint: '5 questions, 60 seconds' },
];

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-8 px-6 py-16">
      <div>
        <p className="font-mono text-sm uppercase tracking-widest text-muted-foreground">404</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">Not here.</h1>
        <p className="mt-3 text-muted-foreground">
          The page you asked for doesn&apos;t exist — or it&apos;s a review link that has aged
          out (we hard-delete uploaded code after 7 days).
        </p>
      </div>

      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Try one of these
        </p>
        <ul className="mt-3 space-y-2">
          {SUGGESTIONS.map((s) => (
            <li key={s.href}>
              <Link
                href={s.href}
                className="group flex items-center justify-between gap-4 rounded-lg border border-border bg-background p-4 transition hover:border-foreground"
              >
                <div>
                  <p className="font-medium">{s.label}</p>
                  <p className="text-xs text-muted-foreground">{s.hint}</p>
                </div>
                <span aria-hidden className="font-mono text-xs text-muted-foreground transition group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-sm text-muted-foreground">
        Still stuck?{' '}
        <a
          href="mailto:support@rulepack.io?subject=Broken%20link"
          className="underline hover:text-foreground"
        >
          Tell us what link sent you here
        </a>
        {' '}— we&apos;ll fix it.
      </p>
    </main>
  );
}
