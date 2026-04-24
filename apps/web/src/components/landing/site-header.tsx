'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

/**
 * Landing-page top bar. Client component because of the mobile disclosure menu.
 * Above-the-fold paint still happens because Next streams the static outer shell
 * before hydration; the menu button hydrates after.
 */
export function LandingHeader() {
  const [open, setOpen] = useState(false);

  // Close on route change fallback (not strictly necessary — Next resets state on nav)
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open]);

  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <Link
          href="/"
          className="flex items-baseline gap-2 outline-none focus-visible:ring-2 focus-visible:ring-foreground"
        >
          <span className="font-mono text-lg font-bold tracking-tight">rulepack</span>
          <span className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            pre-launch
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-7 text-sm md:flex">
          <Link
            href="/#how-it-works"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            How it works
          </Link>
          <Link
            href="/#what-we-check"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            What we check
          </Link>
          <Link
            href="/pro"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            Pro
          </Link>
          <Link
            href="/fixes"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            Fixes
          </Link>
          <Link
            href="/#faq"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            FAQ
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <a
            href="https://github.com/rulepackhq"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden text-sm text-muted-foreground transition-colors hover:text-foreground lg:inline"
          >
            GitHub
          </a>
          <Link
            href="/review"
            className="inline-flex h-8 items-center rounded-md bg-foreground px-3 text-xs font-semibold text-background transition hover:opacity-90"
          >
            Run free review
          </Link>

          {/* Mobile disclosure */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-controls="landing-mobile-nav"
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition hover:border-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground focus:outline-none md:hidden"
          >
            {open ? <IconClose /> : <IconMenu />}
          </button>
        </div>
      </div>

      {open ? (
        <nav
          id="landing-mobile-nav"
          aria-label="Primary (mobile)"
          className="border-t border-border bg-background/95 px-6 py-4 md:hidden"
        >
          <ul className="grid gap-1 text-sm">
            <MobileLink href="/#how-it-works" onNav={() => setOpen(false)}>How it works</MobileLink>
            <MobileLink href="/#what-we-check" onNav={() => setOpen(false)}>What we check</MobileLink>
            <MobileLink href="/pro" onNav={() => setOpen(false)}>Pro</MobileLink>
            <MobileLink href="/fixes" onNav={() => setOpen(false)}>Fixes</MobileLink>
            <MobileLink href="/blog" onNav={() => setOpen(false)}>Blog</MobileLink>
            <MobileLink href="/about" onNav={() => setOpen(false)}>About</MobileLink>
            <MobileLink href="/#faq" onNav={() => setOpen(false)}>FAQ</MobileLink>
            <li className="mt-2 border-t border-border pt-3">
              <a
                href="https://github.com/rulepackhq"
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded px-2 py-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                GitHub ↗
              </a>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}

function MobileLink({
  href,
  onNav,
  children,
}: {
  href: string;
  onNav: () => void;
  children: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        onClick={onNav}
        className="block rounded px-2 py-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
      >
        {children}
      </Link>
    </li>
  );
}

function IconMenu() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <line x1="4" y1="7" x2="20" y2="7" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17" x2="20" y2="17" />
    </svg>
  );
}

function IconClose() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
  );
}
