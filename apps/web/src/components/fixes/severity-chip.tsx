import { SEVERITY_META, type FixEntry } from '@/lib/fixes-data';

interface SeverityChipProps {
  severity: FixEntry['severity'];
  size?: 'sm' | 'md';
}

// Non-color glyphs so colorblind users have a second signal.
const SEVERITY_GLYPH: Record<FixEntry['severity'], string> = {
  critical: '●',
  high: '▲',
  medium: '◆',
  low: '·',
  info: '○',
};

/**
 * Color-coded severity pill. SSR-only, no client JS.
 * Kept intentionally minimal — this renders ~50 times per index page.
 */
export function SeverityChip({ severity, size = 'sm' }: SeverityChipProps) {
  const meta = SEVERITY_META[severity];
  const glyph = SEVERITY_GLYPH[severity];
  const sizing =
    size === 'sm' ? 'px-1.5 py-0.5 text-[10px] gap-1' : 'px-2 py-1 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded border font-mono font-semibold uppercase tracking-wider ${meta.color} ${meta.bg} ${sizing}`}
      aria-label={`Severity: ${meta.label}`}
    >
      <span aria-hidden="true">{glyph}</span>
      {meta.label}
    </span>
  );
}
