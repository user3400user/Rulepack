/**
 * Horizontal nav for admin pages. Included once per /admin/* route — layout-less
 * because the admin area is small enough that a shared layout creates more noise than
 * value (only 5 routes).
 */
export function AdminNav() {
  return (
    <nav className="border-b border-border bg-muted/20">
      <div className="mx-auto flex max-w-5xl items-center gap-6 overflow-x-auto px-6 py-3 font-mono text-sm">
        <a href="/admin" className="hover:text-foreground">
          Overview
        </a>
        <a href="/admin/approve" className="hover:text-foreground">
          Approve
        </a>
        <a href="/admin/pipeline" className="hover:text-foreground">
          Pipeline
        </a>
        <a href="/admin/newsletter" className="hover:text-foreground">
          Newsletter
        </a>
        <a href="/admin/audit" className="hover:text-foreground">
          Audit
        </a>
        <div className="ml-auto">
          <a
            href="/"
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            ← site
          </a>
        </div>
      </div>
    </nav>
  );
}
