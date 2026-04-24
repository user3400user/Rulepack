import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2, FileText, Wrench, Eye, ShieldAlert, ExternalLink } from 'lucide-react';
import {
  listAllFixes,
  getFixBySlug,
  relatedFixes,
  CATEGORY_LABELS,
  type FixEntry,
} from '@/lib/fixes-data';
import {
  pageMetadata,
  articleSchema,
  howToSchema,
  breadcrumbSchema,
  softwareSourceCodeSchema,
} from '@/lib/seo';
import { JsonLd } from '@/components/json-ld';
import { SiteFooter } from '@/components/site-footer';
import { SeverityChip } from '@/components/fixes/severity-chip';
import { CategoryChip } from '@/components/fixes/category-chip';
import { CodeBlock } from '@/components/fixes/code-block';
import { RelatedFixes } from '@/components/fixes/related-fixes';
import { DetailSection, DetectionBadge } from '@/components/fixes/fix-detail-sections';
import { FIX_CONTENT, fallbackContent, type FixContent } from '@/components/fixes/fix-content';

export const revalidate = 3600;

// Pinned publish date for article schema. Rev this when rubric content meaningfully
// changes; do not set to today's date or Google rich-results will reject it as future.
const FIXES_PUBLISHED_AT = '2026-04-24';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const fixes = await listAllFixes();
  return fixes.map((f) => ({ slug: f.slug }));
}

function enrichment(fix: FixEntry): FixContent {
  return FIX_CONTENT[fix.id] ?? fallbackContent(CATEGORY_LABELS[fix.category], fix.title);
}

function truncate(input: string, max: number): string {
  if (input.length <= max) return input;
  const slice = input.slice(0, max - 1);
  const lastSpace = slice.lastIndexOf(' ');
  return `${slice.slice(0, lastSpace > 0 ? lastSpace : slice.length)}…`;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const fix = await getFixBySlug(slug);
  if (!fix) return { title: 'Fix not found', robots: { index: false, follow: false } };

  const desc = truncate(`${fix.description} Fix: ${fix.fixSummary}`, 155);

  return pageMetadata({
    title: `How to fix: ${fix.title}`,
    description: desc,
    path: `/fixes/${fix.slug}`,
    og: { type: 'article' },
    keywords: [
      'Claude Code',
      CATEGORY_LABELS[fix.category],
      fix.id,
      `${fix.severity} severity`,
      '.claude',
    ],
  });
}

export default async function FixDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const fix = await getFixBySlug(slug);
  if (!fix) notFound();

  const content = enrichment(fix);
  const related = await relatedFixes(fix.slug, 4);
  const categoryLabel = CATEGORY_LABELS[fix.category];

  // HowTo steps: prefer content.fixSteps, fall back to a single-step from fixSummary.
  const howToSteps =
    content.fixSteps && content.fixSteps.length > 0
      ? content.fixSteps.map((s, idx) => ({ name: `Step ${idx + 1}`, text: s }))
      : [{ name: 'Apply fix', text: fix.fixSummary }];

  const schemas: Record<string, unknown>[] = [
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Fixes', path: '/fixes' },
      { name: categoryLabel, path: `/fixes/category/${fix.category}` },
      { name: fix.title, path: `/fixes/${fix.slug}` },
    ]),
    articleSchema({
      headline: `How to fix: ${fix.title}`,
      description: fix.description,
      path: `/fixes/${fix.slug}`,
      // Pinned to the rubric-v0.1 publish date. Bump per check when content changes.
      datePublished: FIXES_PUBLISHED_AT,
      keywords: [categoryLabel, fix.severity, fix.id],
    }),
    howToSchema({
      name: `How to fix: ${fix.title}`,
      description: fix.fixSummary,
      path: `/fixes/${fix.slug}`,
      steps: howToSteps,
    }),
  ];

  if (content.beforeCode || content.afterCode) {
    schemas.push(
      softwareSourceCodeSchema({
        name: `${fix.id} — ${fix.title}`,
        description: fix.fixSummary,
        programmingLanguage: content.codeLang ?? 'bash',
        path: `/fixes/${fix.slug}`,
      }),
    );
  }

  return (
    <>
      <JsonLd schema={schemas} />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
          <Link href="/fixes" className="hover:text-foreground">
            all fixes
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/fixes/category/${fix.category}`}
            className="hover:text-foreground"
          >
            {categoryLabel.toLowerCase()}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground">{fix.id.toLowerCase()}</span>
        </nav>

        <article className="space-y-10">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityChip severity={fix.severity} size="md" />
              <CategoryChip category={fix.category} />
              <code className="rounded border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                {fix.id}
              </code>
              <DetectionBadge detection={fix.detection} />
            </div>
            <h1 className="text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              {fix.title}
            </h1>
            <p className="text-lg text-muted-foreground">{fix.description}</p>
          </header>

          <DetailSection id="what" title="What this is">
            {content.impact.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </DetailSection>

          <DetailSection id="matters" title="Why it matters">
            <p>
              This check is rated{' '}
              <strong className="text-foreground">{fix.severity}</strong>. In the Rulepack rubric,
              severity reflects the ratio of blast radius to fix cost. A{' '}
              <em>{fix.severity}</em> finding here means{' '}
              {renderSeverityExplanation(fix.severity)}
            </p>
            <p>
              When we see <span className="font-mono">{fix.id}</span> on a real setup, it is almost
              always in the {categoryLabel.toLowerCase()} surface area — specifically{' '}
              {renderSurfaceHint(fix.category)}.
            </p>
          </DetailSection>

          <DetailSection id="detect" title="How we detect it">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <Eye className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <strong>{fix.detection}</strong>
              <span className="text-muted-foreground">— {renderDetectionMode(fix.detection)}</span>
            </p>
            {fix.evidenceRule && (
              <div className="rounded-lg border border-border bg-muted/20 p-4">
                <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  <FileText className="h-3 w-3" aria-hidden="true" /> evidence rule
                </div>
                <code className="block font-mono text-[13px] leading-relaxed text-foreground/80">
                  {fix.evidenceRule}
                </code>
              </div>
            )}
            {content.detectionNote && (
              <p className="text-muted-foreground">{content.detectionNote}</p>
            )}
            {fix.evidenceRequired.length > 0 && (
              <p className="text-sm text-muted-foreground">
                Every finding of this check cites:{' '}
                {fix.evidenceRequired.map((e, idx) => (
                  <span key={e}>
                    <code className="rounded bg-muted px-1 font-mono text-xs">{e}</code>
                    {idx < fix.evidenceRequired.length - 1 ? ', ' : '.'}
                  </span>
                ))}
              </p>
            )}
          </DetailSection>

          <DetailSection id="fix" title="The fix">
            <p>
              <strong>In one line:</strong> {fix.fixSummary}
            </p>

            {(content.beforeCode || content.afterCode) && (
              <div className="space-y-3">
                {content.codeContextPath && (
                  <p className="font-mono text-[12px] text-muted-foreground">
                    <Wrench className="inline h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />{' '}
                    Typical location:{' '}
                    <code className="rounded bg-muted px-1 text-[11px]">
                      {content.codeContextPath}
                    </code>
                  </p>
                )}
                {content.beforeCode && (
                  <CodeBlock language={content.codeLang ?? 'bash'} label="before">
                    {content.beforeCode}
                  </CodeBlock>
                )}
                {content.afterCode && (
                  <CodeBlock language={content.codeLang ?? 'bash'} label="after">
                    {content.afterCode}
                  </CodeBlock>
                )}
              </div>
            )}

            {content.fixSteps && content.fixSteps.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  Step by step
                </h3>
                <ol className="space-y-2 text-[15px]">
                  {content.fixSteps.map((step, idx) => (
                    <li key={idx} className="flex gap-3">
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border bg-muted/40 font-mono text-[11px] text-muted-foreground">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {fix.references && fix.references.length > 0 && (
              <div className="space-y-2 pt-2">
                <h3 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  References
                </h3>
                <ul className="space-y-1 text-sm">
                  {fix.references.map((ref) => (
                    <li key={ref}>
                      <a
                        href={ref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        <span className="break-all">{ref}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </DetailSection>

          <DetailSection id="verify" title="Verify it worked">
            <ul className="space-y-2 text-[15px]">
              {(content.verifySteps ?? [
                'Re-run the Rulepack review and confirm this check no longer fires.',
                'Check adjacent files for the same pattern — issues like this tend to travel in pairs.',
              ]).map((step, idx) => (
                <li key={idx} className="flex gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </DetailSection>

          {/* RelatedFixes returns null on empty internally — no double guard needed. */}
          <RelatedFixes fixes={related} />

          {/* CTA */}
          <section
            aria-label="Call to action"
            className="rounded-lg border border-border bg-muted/30 p-6"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="max-w-md">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                    Free review
                  </span>
                </div>
                <h2 className="mt-2 text-lg font-semibold tracking-tight">
                  Does your setup have this — and 49 others?
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Upload your <code className="rounded bg-muted px-1 font-mono text-xs">.claude/</code>{' '}
                  folder or paste a GitHub URL. Top 3 findings free.
                </p>
              </div>
              <Link
                href="/review"
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md bg-foreground px-4 text-sm font-semibold text-background hover:opacity-90"
                data-plausible-event-name={`fix_detail_cta:${fix.id}`}
              >
                Run the free review <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}

function renderSeverityExplanation(severity: FixEntry['severity']): string {
  switch (severity) {
    case 'critical':
      return 'the blast radius reaches secrets, code execution, or destructive file operations — and the fix is typically small. Fix first, fix now.';
    case 'high':
      return 'the failure mode breaks sessions, leaks intent, or sets up for a critical issue later. Close within the current sprint.';
    case 'medium':
      return 'the issue compounds over time. No single session will be destroyed by it, but a team that ignores it for a quarter will feel it.';
    case 'low':
      return 'the impact is narrow or easily noticed. Still worth fixing during any nearby touch of the file.';
    case 'info':
      return 'this is a signal, not a severity — the check surfaces a pattern worth reviewing but does not imply a defect.';
    default:
      return 'fix it when convenient.';
  }
}

function renderSurfaceHint(category: FixEntry['category']): string {
  switch (category) {
    case 'security':
      return 'shell hooks, settings.json, and any file that handles tokens or path interpolation';
    case 'memory':
      return 'CLAUDE.md and the ~/.claude/projects/<slug>/memory/ directory';
    case 'rules':
      return '.claude/rules/*.md files';
    case 'commands':
      return '.claude/commands/*.md files';
    case 'hooks':
      return '.claude/hooks/*.sh and the PreToolUse/PostToolUse wiring in settings.json';
    case 'mcp':
      return 'the mcpServers block in settings.json and the servers it references';
    case 'settings':
      return '.claude/settings.json and .claude/settings.local.json';
    case 'anti_patterns':
      return 'the intersection of git history, commit conventions, and the rules that govern them';
    default:
      return 'the .claude/ directory';
  }
}

function renderDetectionMode(detection: FixEntry['detection']): string {
  switch (detection) {
    case 'static':
      return 'a deterministic pattern match. No LLM involved. Fast and high-precision.';
    case 'llm':
      return 'a constrained LLM judge reads the file and returns a structured verdict. Lower precision, higher recall.';
    case 'hybrid':
      return 'static match first for candidates, then an LLM judge re-ranks to cut false positives.';
    default:
      return 'automated analysis.';
  }
}
