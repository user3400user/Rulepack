import Link from 'next/link';
import { cookies } from 'next/headers';
import { createServerClient } from '@rulepack/db';
import { CopyInstallBlock } from '@/components/kits/copy-install-block';
import { WhatsNextCard } from '@/components/kits/whats-next-card';
import { KitStatusBadge } from '@/components/kits/kit-status-badge';
import { KitMetaRow } from '@/components/kits/kit-meta-row';

export const dynamic = 'force-dynamic';

interface KitRow {
  license_key: string;
  is_active: boolean;
  activated_at: string | null;
  created_at: string | null;
  revoked_at: string | null;
  kit: {
    slug: string;
    name: string;
    version: string;
    description?: string | null;
    tagline?: string | null;
  } | null;
}

export default async function KitsPage() {
  const kits = await fetchKits();
  const activeKit = kits.find((k) => k.is_active);

  return (
    <main className="px-6 py-10 lg:px-10">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            My kits
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Your installed kits</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Every kit you&apos;ve bought, with the install command ready to copy. License keys are
            baked into the command — no separate step.
          </p>
        </div>
        <Link
          href="/#kits"
          className="inline-flex h-10 items-center rounded-md border border-border bg-background px-4 text-sm transition hover:border-foreground"
        >
          See more kits
        </Link>
      </header>

      {kits.length === 0 ? (
        <EmptyKits />
      ) : (
        <>
          {activeKit && activeKit.kit ? (
            <WhatsNextCard
              kitSlug={activeKit.kit.slug}
              kitName={activeKit.kit.name}
              installedAt={activeKit.activated_at ?? activeKit.created_at}
            />
          ) : null}

          <ul className="mt-8 space-y-5">
            {kits.map((row) => (
              <KitCard key={row.license_key} row={row} />
            ))}
          </ul>
        </>
      )}
    </main>
  );
}

function KitCard({ row }: { row: KitRow }) {
  const kit = row.kit;
  if (!kit) return null;
  const command = `npx rulepack-cli@latest install ${kit.slug} --license ${row.license_key}`;
  return (
    <li className="rounded-xl border border-border bg-background p-6 transition hover:border-foreground/50">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-semibold">{kit.name}</h2>
            <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
              v{kit.version}
            </span>
            <KitStatusBadge active={row.is_active} revokedAt={row.revoked_at ?? undefined} />
          </div>
          {(kit.tagline ?? kit.description) ? (
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{kit.tagline ?? kit.description}</p>
          ) : null}
        </div>
        <Link
          href={`/kits/${kit.slug}`}
          className="font-mono text-xs text-muted-foreground hover:text-foreground"
        >
          Changelog →
        </Link>
      </div>

      <KitMetaRow
        activatedAt={row.activated_at}
        createdAt={row.created_at}
        revokedAt={row.revoked_at ?? undefined}
      />

      <div className="mt-4">
        <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          Install command
        </p>
        <CopyInstallBlock command={command} />
        <p className="mt-2 text-xs text-muted-foreground">
          Runs in any project with{' '}
          <code className="rounded bg-muted px-1 py-0.5 font-mono">.claude/</code>. Safe to re-run
          — idempotent.
        </p>
      </div>

      <div className="mt-5 flex flex-wrap gap-3 border-t border-border pt-4">
        <Link
          href={`/kits/${kit.slug}#included`}
          className="inline-flex h-9 items-center rounded-md border border-border bg-background px-3 text-sm transition hover:border-foreground"
        >
          What&apos;s inside
        </Link>
        <a
          href={`mailto:support@rulepack.io?subject=${encodeURIComponent(
            `${kit.name} — install issue`,
          )}`}
          className="inline-flex h-9 items-center rounded-md border border-border bg-background px-3 text-sm transition hover:border-foreground"
        >
          Install didn&apos;t work?
        </a>
        <Link
          href="/dashboard/billing"
          className="ml-auto inline-flex h-9 items-center font-mono text-xs text-muted-foreground hover:text-foreground"
        >
          License key details →
        </Link>
      </div>
    </li>
  );
}

function EmptyKits() {
  return (
    <div className="mt-8 rounded-2xl border border-dashed border-border bg-muted/10 p-10 text-center">
      <h2 className="text-xl font-semibold">No kits yet</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        Kits ship opinionated rules, hooks, and commands in one install. 30 days of Pro is included
        on every purchase.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/kits/security-baseline"
          className="inline-flex h-10 items-center rounded-md bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90"
        >
          Security Baseline — CHF 49
        </Link>
        <Link
          href="/kits/founders-os"
          className="inline-flex h-10 items-center rounded-md border border-border bg-background px-4 text-sm transition hover:border-foreground"
        >
          Founder&apos;s OS — CHF 89
        </Link>
      </div>
    </div>
  );
}

async function fetchKits(): Promise<KitRow[]> {
  const cookieStore = await cookies();
  const supabase = createServerClient({
    getCookie: (name) => cookieStore.get(name)?.value,
    setCookie: (name, value, options) => {
      try {
        cookieStore.set(name, value, options);
      } catch {
        // noop
      }
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from('licenses')
    .select(
      'license_key, is_active, activated_at, created_at, revoked_at, kit:kits(slug, name, version, description, tagline)',
    )
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  return (data ?? []) as unknown as KitRow[];
}
