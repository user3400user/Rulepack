import { FixCard } from './fix-card';
import type { FixEntry } from '@/lib/fixes-data';

interface RelatedFixesProps {
  fixes: FixEntry[];
}

export function RelatedFixes({ fixes }: RelatedFixesProps) {
  if (fixes.length === 0) return null;

  return (
    <section aria-labelledby="related-fixes-heading" className="space-y-4">
      <h2
        id="related-fixes-heading"
        className="font-mono text-sm uppercase tracking-wider text-muted-foreground"
      >
        Related checks
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {fixes.map((fix) => (
          <FixCard key={fix.slug} fix={fix} />
        ))}
      </div>
    </section>
  );
}
