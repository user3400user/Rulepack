import { notFound } from 'next/navigation';
import Link from 'next/link';
import { cookies } from 'next/headers';
import type { Metadata } from 'next';
import {
  ArrowLeft,
  ExternalLink,
  Layers,
  Clock,
  User,
  History,
  Lock,
  type LucideIcon,
} from 'lucide-react';
import {
  createServerClient,
  createServiceClient,
  scoped,
  type Solution,
} from '@rulepack/db';
import { JsonLd } from '@/components/json-ld';
import {
  pageMetadata,
  breadcrumbSchema,
  softwareSourceCodeSchema,
} from '@/lib/seo';
import { InstallCommandBox } from '@/components/library/install-command-box';
import { InstallButton } from '@/components/library/install-button';
import { PrerequisitesList } from '@/components/library/prerequisites-list';
import { FilePreview, type FilePreviewEntry } from '@/components/library/file-preview';
import { SolutionCard } from '@/components/library/solution-card';
import { ToastProvider } from '@/components/library/toast';
import {
  categoryMeta,
  difficultyDotClass,
  difficultyLabel,
  estimateDurationMinutes,
} from '@/components/library/meta';
import { cn } from '@/lib/cn';

// Dashboard pages are per-user — cannot ISR.
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const solution = await fetchSolution(id);
  if (!solution) return { title: 'Not found · Rulepack Library' };

  const cat = categoryMeta(solution.category);
  return pageMetadata({
    title: `${solution.title} · ${cat.label} · Rulepack`,
    description: `Install ${solution.title} — addresses ${solution.addresses_checks.join(', ') || solution.category}. Rulepack solution library.`,
    path: `/dashboard/library/${id}`,
    noindex: true,
  });
}

interface FileRow {
  path: string;
  file_type?: string | null;
  content?: string | null;
  checksum_sha256?: string | null;
}

interface DetailData {
  solution: Solution;
  files: FileRow[];
  relatedSolutions: Solution[];
  installedAt: string | null;
  lastUpdatedAt: string;
  popularity: number;
}

export default async function SolutionPage({ params }: PageProps) {
  const { id } = await params;
  const data = await loadDetailData(id);
  if (!data) notFound();

  const { solution, files, relatedSolutions, installedAt, lastUpdatedAt, popularity } = data;
  const cat = categoryMeta(solution.category);
  const duration = estimateDurationMinutes(solution.category, solution.skill_level);

  // Group files by inferred type. If the DB doesn't have `file_type` we derive
  // from the path — hooks go under `.claude/hooks/`, rules under `.claude/rules/`, etc.
  const grouped = groupFilesByType(files);

  const installCommand = `npx rulepack add ${solution.id}`;
  const quickSetup = `npm install -g @rulepack/cli && rulepack add ${solution.id}`;

  // Derived metadata (gracefully filled when DB columns are absent).
  const author = 'Rulepack';
  const prerequisites = derivePrerequisites(solution);
  const verifications = deriveVerifications(solution);

  return (
    <ToastProvider>
      <JsonLd
        schema={[
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Dashboard', path: '/dashboard' },
            { name: 'Library', path: '/dashboard/library' },
            { name: solution.title, path: `/dashboard/library/${solution.id}` },
          ]),
          softwareSourceCodeSchema({
            name: solution.title,
            description: `Rulepack solution — ${cat.label} · ${difficultyLabel(solution.skill_level)}`,
            programmingLanguage: 'TypeScript',
            path: `/dashboard/library/${solution.id}`,
          }),
        ]}
      />

      <main className="mx-auto max-w-4xl px-6 py-10">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 font-mono text-xs text-muted-foreground"
        >
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/dashboard" className="hover:text-foreground hover:underline">
                Dashboard
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href="/dashboard/library" className="hover:text-foreground hover:underline">
                Library
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li className="text-foreground">{solution.title}</li>
          </ol>
        </nav>

        <Link
          href="/dashboard/library"
          className="group inline-flex items-center gap-1 font-mono text-xs text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-0.5" aria-hidden />
          back to library
        </Link>

        <header className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider',
                cat.accent,
              )}
            >
              {cat.label}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded border border-border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <span
                className={cn('h-1.5 w-1.5 rounded-full', difficultyDotClass(solution.skill_level))}
                aria-hidden
              />
              {difficultyLabel(solution.skill_level)}
            </span>
            {solution.is_pro_only && (
              <span className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <Lock className="h-2.5 w-2.5" aria-hidden />
                Pro
              </span>
            )}
          </div>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            {solution.title}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            {deriveDescription(solution)}
          </p>

          <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-muted-foreground">
            <MetaItem icon={Layers} label="Version">
              v{solution.current_version}
            </MetaItem>
            <MetaItem icon={Clock} label="Estimated time">
              {duration} min
            </MetaItem>
            <MetaItem icon={User} label="Author">
              {author}
            </MetaItem>
            <MetaItem icon={History} label="Last updated">
              {new Date(lastUpdatedAt).toLocaleDateString()}
            </MetaItem>
            {popularity > 0 && (
              <MetaItem label="Installs">
                {popularity} on this brand
              </MetaItem>
            )}
          </dl>
        </header>

        <section className="mt-10 space-y-3">
          <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Install with one command
          </h2>
          <InstallCommandBox command={installCommand} label="Primary install command" />
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <InstallButton
              solutionId={solution.id}
              solutionTitle={solution.title}
              installedAt={installedAt}
            />
            <details className="group">
              <summary className="cursor-pointer list-none font-mono text-xs text-muted-foreground hover:text-foreground">
                First time?{' '}
                <span className="underline underline-offset-2">Install the CLI →</span>
              </summary>
              <div className="mt-3 max-w-md">
                <InstallCommandBox
                  command={quickSetup}
                  hint="Sets up the CLI globally, then runs install in one line."
                  label="Quick setup for the Rulepack CLI"
                  compact
                />
              </div>
            </details>
          </div>
        </section>

        {prerequisites.length > 0 && (
          <section className="mt-10 space-y-3">
            <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Prerequisites
            </h2>
            <PrerequisitesList items={prerequisites} />
          </section>
        )}

        {solution.addresses_checks.length > 0 && (
          <section className="mt-10 space-y-3">
            <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Addresses
            </h2>
            <ul className="flex flex-wrap gap-2">
              {solution.addresses_checks.map((check) => (
                <li key={check}>
                  <code className="rounded border border-border bg-muted/30 px-2 py-1 font-mono text-xs">
                    {check}
                  </code>
                </li>
              ))}
            </ul>
          </section>
        )}

        {solution.stack_tags.length > 0 && (
          <section className="mt-10 space-y-3">
            <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Applies to
            </h2>
            <ul className="flex flex-wrap gap-2">
              {solution.stack_tags.map((tag) => (
                <li key={tag}>
                  <span className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 font-mono text-xs">
                    {tag}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {grouped.length > 0 && (
          <section className="mt-10 space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              What this installs
            </h2>
            <div className="space-y-5">
              {grouped.map((group) => (
                <div key={group.type} className="space-y-2">
                  <h3 className="font-mono text-xs text-foreground">
                    {fileTypeLabel(group.type)}{' '}
                    <span className="text-muted-foreground">({group.files.length})</span>
                  </h3>
                  <div className="space-y-1.5">
                    {group.files.map((f) => (
                      <FilePreview key={f.path} file={f} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {verifications.length > 0 && (
          <section className="mt-10 space-y-3">
            <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Verify after install
            </h2>
            <div className="space-y-2">
              {verifications.map((cmd, i) => (
                <InstallCommandBox key={`${cmd}-${i}`} command={cmd} compact />
              ))}
            </div>
          </section>
        )}

        {relatedSolutions.length > 0 && (
          <section className="mt-12 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Related in {cat.label}
              </h2>
              <Link
                href={`/dashboard/library?category=${solution.category}`}
                className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground hover:text-foreground"
              >
                Browse all
                <ExternalLink className="h-3 w-3" aria-hidden />
              </Link>
            </div>
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {relatedSolutions.map((s) => (
                <SolutionCard key={s.id} solution={s} compact />
              ))}
            </ul>
          </section>
        )}
      </main>
    </ToastProvider>
  );
}

function MetaItem({
  icon: Icon,
  label,
  children,
}: {
  icon?: LucideIcon;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {Icon && <Icon className="h-3 w-3" aria-hidden />}
      <dt className="sr-only">{label}</dt>
      <dd className="font-mono">
        <span className="text-muted-foreground">{label}:</span>{' '}
        <span className="text-foreground">{children}</span>
      </dd>
    </div>
  );
}

interface FileGroup {
  type: string;
  files: FilePreviewEntry[];
}

function groupFilesByType(files: FileRow[]): FileGroup[] {
  const byType = new Map<string, FilePreviewEntry[]>();
  for (const f of files) {
    const type = f.file_type ?? inferFileType(f.path);
    const entry: FilePreviewEntry = {
      path: f.path,
      content: f.content ?? undefined,
      checksum_sha256: f.checksum_sha256 ?? undefined,
    };
    if (!byType.has(type)) byType.set(type, []);
    byType.get(type)!.push(entry);
  }

  // Stable order — prefer the more load-bearing categories first.
  const order = ['rule', 'hook', 'command', 'memory', 'settings', 'mcp', 'other'];
  const typed = Array.from(byType.entries()).map(([type, fs]) => ({ type, files: fs }));
  typed.sort((a, b) => {
    const ai = order.indexOf(a.type);
    const bi = order.indexOf(b.type);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });
  return typed;
}

function inferFileType(path: string): string {
  if (path.includes('/hooks/') || path.endsWith('.sh')) return 'hook';
  if (path.includes('/rules/')) return 'rule';
  if (path.includes('/commands/')) return 'command';
  if (path.includes('CLAUDE.md') || path.includes('/memory/')) return 'memory';
  if (path.includes('settings.json') || path.includes('settings.local.json'))
    return 'settings';
  if (path.includes('.mcp.json') || path.includes('/mcp/')) return 'mcp';
  return 'other';
}

function fileTypeLabel(type: string): string {
  switch (type) {
    case 'hook':
      return 'Hooks';
    case 'rule':
      return 'Rules';
    case 'command':
      return 'Commands';
    case 'memory':
      return 'Memory templates';
    case 'settings':
      return 'Settings';
    case 'mcp':
      return 'MCP';
    default:
      return 'Other';
  }
}

function deriveDescription(solution: Solution): string {
  const cat = categoryMeta(solution.category).label;
  const checks =
    solution.addresses_checks.length > 0
      ? `addresses ${solution.addresses_checks.join(', ')}`
      : 'a solution without specific check mapping';
  return `${cat} solution — ${checks}. Pinned at v${solution.current_version} in your rulepack.lock.json.`;
}

function derivePrerequisites(solution: Solution): string[] {
  // The schema does not (yet) persist prerequisites. We derive sensible
  // defaults from the category + skill level so the section is never misleading.
  const items: string[] = ['Claude Code CLI >= 1.0', 'A project with a `.claude/` directory (or none — we create one)'];
  if (solution.category === 'hooks') items.push('Bash available on PATH for hook scripts');
  if (solution.category === 'mcp') items.push('MCP-compatible client (Claude Desktop, Claude Code)');
  if (solution.category === 'security' && solution.skill_level === 'advanced')
    items.push('Familiarity with gVisor / sandboxing concepts');
  return items;
}

function deriveVerifications(solution: Solution): string[] {
  const checks: string[] = [`npx rulepack doctor`];
  if (solution.category === 'hooks') {
    checks.push(`cat .claude/settings.json | jq '.hooks'`);
  }
  if (solution.category === 'rules') {
    checks.push(`ls .claude/rules/`);
  }
  if (solution.category === 'commands') {
    checks.push(`ls .claude/commands/`);
  }
  return checks;
}

async function fetchSolution(id: string): Promise<Solution | null> {
  if (!BRAND_ID) return null;
  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);
  const { data } = await db
    .from('solutions')
    .select('*')
    .eq('id', id)
    .eq('is_active', true)
    .maybeSingle();
  return (data as Solution | null) ?? null;
}

async function loadDetailData(id: string): Promise<DetailData | null> {
  if (!BRAND_ID) return null;

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const solution = (await db
    .from('solutions')
    .select('*')
    .eq('id', id)
    .eq('is_active', true)
    .maybeSingle()
    .then((res) => res.data)) as Solution | null;

  if (!solution) return null;

  const cookieStore = await cookies();
  const authClient = createServerClient({
    getCookie: (name) => cookieStore.get(name)?.value,
    setCookie: () => {},
  });
  const {
    data: { user },
  } = await authClient.auth.getUser();

  const [filesRes, relatedRes, installedAt, popularity] = await Promise.all([
    db.raw
      .from('solution_files')
      .select('path, content, checksum_sha256, version')
      .eq('solution_id', solution.id)
      .eq('version', solution.current_version),
    db
      .from('solutions')
      .select('*')
      .eq('is_active', true)
      .eq('category', solution.category),
    user ? fetchLastInstalledAt(supabase, user.id, solution.id) : Promise.resolve<string | null>(null),
    fetchPopularityFor(supabase, solution.id),
  ]);

  const files = (filesRes.data ?? []) as FileRow[];

  const related = ((relatedRes.data ?? []) as Solution[])
    .filter((s) => s.id !== solution.id)
    .slice(0, 3);

  return {
    solution,
    files,
    relatedSolutions: related,
    installedAt,
    lastUpdatedAt: solution.updated_at || solution.created_at,
    popularity,
  };
}

async function fetchLastInstalledAt(
  supabase: ReturnType<typeof createServiceClient>,
  userId: string,
  solutionId: string,
): Promise<string | null> {
  const { data } = await supabase
    .from('audit_log' as never)
    .select('created_at')
    .eq('brand_id', BRAND_ID)
    .eq('actor_id', userId)
    .eq('target_type', 'solution')
    .eq('target_id', solutionId)
    .eq('action', 'solution.installed')
    .order('created_at', { ascending: false })
    .limit(1);

  const row = ((data ?? []) as Array<{ created_at: string }>)[0];
  return row?.created_at ?? null;
}

async function fetchPopularityFor(
  supabase: ReturnType<typeof createServiceClient>,
  solutionId: string,
): Promise<number> {
  const { count } = await supabase
    .from('audit_log' as never)
    .select('*', { count: 'exact', head: true })
    .eq('brand_id', BRAND_ID)
    .eq('target_type', 'solution')
    .eq('target_id', solutionId)
    .eq('action', 'solution.installed');
  return count ?? 0;
}
