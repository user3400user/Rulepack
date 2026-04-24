'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';

const LINKS: Array<{ href: string; label: string }> = [
  { href: '/dashboard', label: 'Overview' },
  { href: '/dashboard/library', label: 'Library' },
  { href: '/dashboard/search', label: 'Search' },
  { href: '/dashboard/reviews', label: 'Reviews' },
  { href: '/dashboard/kits', label: 'My Kits' },
  { href: '/dashboard/updates', label: 'Updates' },
  { href: '/dashboard/billing', label: 'Billing' },
  { href: '/dashboard/settings', label: 'Settings' },
];

export function DashboardNav({ email }: { email: string }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close the mobile drawer when the user navigates.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        aria-label="Dashboard navigation"
        className="fixed left-0 top-0 hidden h-screen w-56 flex-col border-r border-border bg-background p-6 sm:flex"
      >
        <Link
          href="/"
          className="font-mono text-lg font-bold outline-none focus-visible:ring-2 focus-visible:ring-foreground"
        >
          rulepack
        </Link>
        <nav className="mt-8 flex flex-1 flex-col gap-1 font-mono text-sm" aria-label="Primary">
          {LINKS.map((link) => (
            <DashLink
              key={link.href}
              href={link.href}
              active={isActive(pathname, link.href)}
            >
              {link.label}
            </DashLink>
          ))}
        </nav>
        <div className="border-t border-border pt-4 font-mono text-[11px] text-muted-foreground">
          <span className="block truncate" title={email}>
            {email}
          </span>
          <Link
            href="/api/auth/signout"
            className="mt-1 block text-muted-foreground transition hover:text-foreground"
          >
            Sign out →
          </Link>
        </div>
      </aside>

      {/* Mobile top-bar + drawer */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:hidden">
        <Link href="/" className="font-mono text-base font-bold">
          rulepack
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-controls="dashboard-mobile-nav"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition hover:border-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground focus:outline-none"
        >
          {mobileOpen ? <IconClose /> : <IconMenu />}
        </button>
      </header>

      {mobileOpen ? (
        <nav
          id="dashboard-mobile-nav"
          aria-label="Dashboard navigation (mobile)"
          className="fixed inset-x-0 top-[57px] z-30 border-b border-border bg-background p-4 shadow-lg sm:hidden"
        >
          <ul className="grid gap-1 font-mono text-sm">
            {LINKS.map((link) => (
              <li key={link.href}>
                <DashLink href={link.href} active={isActive(pathname, link.href)}>
                  {link.label}
                </DashLink>
              </li>
            ))}
            <li className="mt-2 border-t border-border pt-3">
              <Link
                href="/api/auth/signout"
                className="block rounded px-2 py-1.5 text-muted-foreground transition hover:text-foreground"
              >
                Sign out →
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </>
  );
}

function DashLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'block rounded px-2 py-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground',
        active
          ? 'bg-muted text-foreground'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
    >
      {children}
    </Link>
  );
}

function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === '/dashboard') return pathname === '/dashboard';
  return pathname === href || pathname.startsWith(`${href}/`);
}

function IconMenu() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <line x1="4" y1="7" x2="20" y2="7" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17" x2="20" y2="17" />
    </svg>
  );
}

function IconClose() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
  );
}
