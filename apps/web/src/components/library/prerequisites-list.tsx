import { CircleDot } from 'lucide-react';

interface PrerequisitesListProps {
  items: string[];
}

/**
 * Renders the list of prerequisites for a solution. Stable, minimal — used both
 * on the detail page and inside tooltips. Caller decides whether to render an
 * empty state; we just return null so the parent can collapse the section.
 */
export function PrerequisitesList({ items }: PrerequisitesListProps) {
  if (!items || items.length === 0) return null;
  return (
    <ul className="space-y-2">
      {items.map((item, idx) => (
        <li
          key={`${idx}-${item}`}
          className="flex items-start gap-2 font-mono text-sm text-foreground/90"
        >
          <CircleDot
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground"
            aria-hidden
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
