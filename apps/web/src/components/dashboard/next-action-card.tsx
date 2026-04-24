import Link from 'next/link';

type Action =
  | { kind: 'run-first-review' }
  | { kind: 'install-security-kit'; shareToken?: string }
  | { kind: 'install-founders-kit'; shareToken?: string }
  | { kind: 're-review'; shareToken: string }
  | { kind: 'browse-library' }
  | { kind: 'upgrade-pro' };

export function NextActionCard({ action }: { action: Action }) {
  const spec = describe(action);
  return (
    <section
      aria-labelledby="next-action"
      className="relative overflow-hidden rounded-2xl border border-foreground/60 bg-gradient-to-br from-muted/30 to-background p-6 md:p-8"
    >
      <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Next action
          </p>
          <h2 id="next-action" className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">
            {spec.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{spec.reason}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href={spec.primary.href}
            className="inline-flex h-11 items-center rounded-md bg-foreground px-5 text-sm font-semibold text-background transition hover:opacity-90"
          >
            {spec.primary.label}
          </Link>
          {spec.secondary ? (
            <Link
              href={spec.secondary.href}
              className="inline-flex h-11 items-center rounded-md border border-border bg-background px-5 text-sm transition hover:border-foreground"
            >
              {spec.secondary.label}
            </Link>
          ) : null}
        </div>
      </div>
      <Decoration />
    </section>
  );
}

function describe(action: Action): {
  title: string;
  reason: string;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
} {
  switch (action.kind) {
    case 'run-first-review':
      return {
        title: 'Run your first review',
        reason:
          'Point us at a .claude/ folder or a GitHub repo. We run 50 checks across 8 categories in ~60 seconds and return your top 3 fixes — free.',
        primary: { label: 'Start review', href: '/review' },
        secondary: { label: 'Take the quiz first', href: '/quiz' },
      };
    case 'install-security-kit':
      return {
        title: 'Install Security Baseline — it fixes your top critical',
        reason:
          'Your latest review flagged security issues. Security Baseline installs the 8 highest-signal rules, 2 hooks, and 3 commands in one command. 30 days of Pro included.',
        primary: { label: 'See the kit', href: '/kits/security-baseline' },
        secondary: action.shareToken
          ? { label: 'View the review', href: `/r/${action.shareToken}` }
          : undefined,
      };
    case 'install-founders-kit':
      return {
        title: "Install Founder's OS — workflow-first",
        reason:
          'Now that you know what\'s off, wire the baseline. Founder\'s OS ships journal, note-capture, customer-interview templates, and session hooks in one install.',
        primary: { label: "See Founder's OS", href: '/kits/founders-os' },
        secondary: { label: 'Browse all kits', href: '/#kits' },
      };
    case 're-review':
      return {
        title: 'Re-run the review to see the delta',
        reason:
          "You installed a kit. Run the review again and watch the score move. Deltas across reviews are how we learn what's working — and what still isn't.",
        primary: { label: 'Run review', href: '/review' },
        secondary: { label: 'Open last result', href: `/r/${action.shareToken}` },
      };
    case 'browse-library':
      return {
        title: 'Browse the solution library',
        reason:
          'Your baseline is in. The library has 40+ fix-packs for specific pain points — install with one command, swap out when you\'re done.',
        primary: { label: 'Open library', href: '/dashboard/library' },
      };
    case 'upgrade-pro':
      return {
        title: 'Unlock every finding — Pro',
        reason:
          'You have a kit installed and a review on file. Pro reveals all findings (not just the top 3), adds unlimited re-reviews, and gives you access to the full solution library.',
        primary: { label: 'See Pro', href: '/pro' },
        secondary: { label: 'Not now', href: '/dashboard/library' },
      };
  }
}

function Decoration() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-gradient-to-br from-foreground/10 to-transparent blur-3xl"
    />
  );
}
