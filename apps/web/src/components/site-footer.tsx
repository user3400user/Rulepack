export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border">
      <div className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10 text-sm sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <div className="font-mono text-lg font-bold">rulepack</div>
          <p className="max-w-xs text-muted-foreground">
            Free AI review of your Claude Code setup. Curated kits, honest pricing, no dark
            patterns.
          </p>
        </div>

        <nav className="grid grid-cols-2 gap-6 text-muted-foreground sm:grid-cols-3">
          <FooterColumn title="Product">
            <FooterLink href="/">Home</FooterLink>
            <FooterLink href="/review">Free review</FooterLink>
            <FooterLink href="/pro">Pro</FooterLink>
            <FooterLink href="/quiz">Quiz</FooterLink>
          </FooterColumn>
          <FooterColumn title="Kits">
            <FooterLink href="/kits/security-baseline">Security Baseline</FooterLink>
            <FooterLink href="/kits/founders-os">Founder&apos;s OS</FooterLink>
            <FooterLink href="/blog">Blog</FooterLink>
          </FooterColumn>
          <FooterColumn title="Legal">
            <FooterLink href="/about">About</FooterLink>
            <FooterLink href="/legal/privacy">Privacy</FooterLink>
            <FooterLink href="/legal/terms">Terms</FooterLink>
            <FooterLink href="/legal/refunds">Refunds</FooterLink>
            <FooterLink href="/legal/impressum">Impressum</FooterLink>
          </FooterColumn>
        </nav>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-3xl flex-col gap-2 px-6 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Rulepack</span>
          <span>
            Not affiliated with Anthropic. Claude and Claude Code are trademarks of Anthropic PBC.
          </span>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="font-mono text-xs uppercase tracking-wider text-foreground">{title}</h3>
      <ul className="mt-3 space-y-2">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <a href={href} className="hover:text-foreground">
        {children}
      </a>
    </li>
  );
}
