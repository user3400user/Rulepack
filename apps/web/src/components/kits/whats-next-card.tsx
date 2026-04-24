import Link from 'next/link';

interface WhatsNextCardProps {
  kitSlug: string;
  kitName: string;
  installedAt: string | null;
}

export function WhatsNextCard({ kitSlug, kitName, installedAt }: WhatsNextCardProps) {
  const freshlyInstalled =
    installedAt && Date.now() - new Date(installedAt).getTime() < 7 * 24 * 60 * 60 * 1000;

  const actions = getActions(kitSlug);

  return (
    <section className="rounded-2xl border border-foreground/50 bg-gradient-to-br from-muted/30 to-background p-6">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
        {freshlyInstalled ? 'What to do next' : 'Recently installed'}
      </p>
      <h2 className="mt-2 text-xl font-semibold">
        {freshlyInstalled
          ? `${kitName} is live — here's your next move`
          : `${kitName} is keeping watch`}
      </h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {actions.map((a, idx) => (
          <li
            key={a.label}
            className="rounded-lg border border-border bg-background p-4 text-sm"
          >
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              Step {idx + 1}
            </p>
            <p className="mt-1 font-medium">{a.label}</p>
            <p className="mt-1 text-xs text-muted-foreground">{a.hint}</p>
            <Link
              href={a.href}
              className="mt-3 inline-flex h-8 items-center rounded border border-border px-2 text-xs transition hover:border-foreground"
            >
              {a.cta}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function getActions(slug: string) {
  if (slug === 'security-baseline') {
    return [
      {
        label: 'Verify the install',
        hint: 'Run the free review to confirm all 8 rules are active.',
        cta: 'Run review',
        href: '/review',
      },
      {
        label: 'Audit existing hooks',
        hint: 'Security Baseline adds guardrails — some of your old hooks may now conflict.',
        cta: 'Read the audit guide',
        href: '/blog/security-baseline-audit',
      },
      {
        label: 'Explore the library',
        hint: 'With the baseline in place, browse fix-packs for specific pain points.',
        cta: 'Open library',
        href: '/dashboard/library',
      },
    ];
  }
  if (slug === 'founders-os') {
    return [
      {
        label: 'Create your first journal entry',
        hint: 'Run /journal in your project to test the workflow.',
        cta: 'Quickstart guide',
        href: '/kits/founders-os#quickstart',
      },
      {
        label: 'Set up the vault',
        hint: 'Founder\'s OS ships a vault generator — 2 minutes to initialize.',
        cta: 'Vault setup',
        href: '/kits/founders-os#vault',
      },
      {
        label: 'Run a baseline review',
        hint: 'Make sure your setup is structurally sound before layering workflow rules.',
        cta: 'Run review',
        href: '/review',
      },
    ];
  }
  return [
    {
      label: 'Verify the install',
      hint: 'Run the free review to see the kit in action.',
      cta: 'Run review',
      href: '/review',
    },
    {
      label: 'Browse solutions',
      hint: 'Add fix-packs from the library to extend the kit.',
      cta: 'Open library',
      href: '/dashboard/library',
    },
    {
      label: 'Read the changelog',
      hint: 'See what changed in the latest version.',
      cta: 'Changelog',
      href: `/kits/${slug}#changelog`,
    },
  ];
}
