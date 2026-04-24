import Link from 'next/link';
import { CATEGORY_LABELS } from '@/lib/fixes-data';
import type { RubricCategory } from '@/lib/fixes-data';

interface CategoryChipProps {
  category: RubricCategory;
  linkToCategory?: boolean;
}

export function CategoryChip({ category, linkToCategory = true }: CategoryChipProps) {
  const label = CATEGORY_LABELS[category];
  const className =
    'inline-flex items-center rounded border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground outline-none transition-colors hover:text-foreground hover:border-foreground/30 focus-visible:ring-2 focus-visible:ring-foreground/40';

  if (linkToCategory) {
    return (
      <Link href={`/fixes/category/${category}`} className={className}>
        {label}
      </Link>
    );
  }
  return <span className={className}>{label}</span>;
}
