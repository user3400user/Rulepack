import type { Metadata } from 'next';
import { loadRubric } from '@rulepack/content-pipeline/rubric';
import { SiteFooter } from '@/components/site-footer';

export const metadata: Metadata = {
  title: 'The Rulepack rubric — 50 checks we run on every Claude Code setup',
  description:
    'See exactly what the free review checks for: 50 rules across security, memory, rules, commands, hooks, MCP, settings, and anti-patterns.',
};

export const revalidate = 3600;

export default function RubricPage() {
  const { rubric, checks } = loadRubric();

  const byCategory = new Map<string, typeof checks>();
  for (const check of checks) {
    const cat = check.id.split('-')[0]!;
    if (!byCategory.has(cat)) byCategory.set(cat, []);
    byCategory.get(cat)!.push(check);
  }

  const CATEGORIES: Record<string, string> = {
    SEC: 'Security',
    MEM: 'Memory',
    RUL: 'Rules',
    CMD: 'Commands',
    HOK: 'Hooks',
    MCP: 'MCP',
    SET: 'Settings',
    AP: 'Anti-Patterns',
  };

  return (
    <>
      <main className="mx-auto max-w-3xl px-6 py-16">
        <a href="/" className="font-mono text-sm text-muted-foreground hover:text-foreground">
          ← back
        </a>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight">The rubric</h1>
        <p className="mt-2 text-muted-foreground">
          {checks.length} checks across {byCategory.size} categories. Version{' '}
          <code className="font-mono">{rubric.version}</code>, updated {rubric.updated_at}.
          Transparency matters — see exactly what we look for before you upload anything.
        </p>

        <div className="mt-12 space-y-12">
          {[...byCategory.entries()].map(([prefix, entries]) => (
            <section key={prefix}>
              <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                {CATEGORIES[prefix] ?? prefix} ({entries.length})
              </h2>
              <div className="mt-4 space-y-6">
                {entries.map((c) => (
                  <article key={c.id}>
                    <div className="flex items-baseline gap-3">
                      <code className="font-mono text-xs">{c.id}</code>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${severityClass(
                          c.severity,
                        )}`}
                      >
                        {c.severity}
                      </span>
                      <h3 className="font-semibold">{c.title}</h3>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

function severityClass(severity: string): string {
  switch (severity) {
    case 'critical':
      return 'bg-score-critical/10 text-score-critical';
    case 'high':
      return 'bg-score-low/10 text-score-low';
    case 'medium':
      return 'bg-score-medium/10 text-score-medium';
    default:
      return 'bg-muted text-muted-foreground';
  }
}
