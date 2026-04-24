import Link from 'next/link';
import {
  Shield,
  Brain,
  ScrollText,
  Terminal,
  GitMerge,
  Network,
  Settings,
  AlertTriangle,
  ArrowUpRight,
} from 'lucide-react';
import { loadRubric, type RubricCategory } from '@rulepack/content-pipeline/rubric';
import {
  CATEGORY_LABELS,
  CATEGORY_DESCRIPTIONS,
} from '@/lib/fixes-data';
import { MotionSection, MotionChild } from './motion-section';

/**
 * The 8-category rubric grid. Server component — rubric counts pulled from the
 * YAML on every build; zero client-side data cost.
 */

const ICON_MAP: Record<RubricCategory, typeof Shield> = {
  security: Shield,
  memory: Brain,
  rules: ScrollText,
  commands: Terminal,
  hooks: GitMerge,
  mcp: Network,
  settings: Settings,
  anti_patterns: AlertTriangle,
};

const CATEGORY_ORDER: RubricCategory[] = [
  'security',
  'memory',
  'rules',
  'commands',
  'hooks',
  'mcp',
  'settings',
  'anti_patterns',
];

export function CategoriesGrid() {
  const { rubric } = loadRubric();

  const cards = CATEGORY_ORDER.map((cat) => ({
    key: cat,
    label: CATEGORY_LABELS[cat],
    description: CATEGORY_DESCRIPTIONS[cat],
    count: rubric[cat].length,
    Icon: ICON_MAP[cat],
    href: `/fixes#${cat}`,
  }));

  const totalChecks = cards.reduce((sum, c) => sum + c.count, 0);

  return (
    <MotionSection
      id="what-we-check"
      ariaLabelledBy="what-we-check-heading"
      className="border-b border-border"
    >
      <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
        <div className="mb-14 flex flex-col gap-4">
          <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            What we check
          </span>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <h2
              id="what-we-check-heading"
              className="max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              {totalChecks} checks across 8 categories.
            </h2>
            <p className="max-w-sm text-sm text-muted-foreground sm:text-right">
              Versioned rubric · static + LLM-assisted detections · every finding
              cites file and line.
            </p>
          </div>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map(({ key, label, description, count, Icon, href }) => (
            <MotionChild key={key} as="li">
              <Link
                href={href}
                className="group flex h-full flex-col gap-3 rounded-xl border border-border bg-background p-5 transition-all hover:-translate-y-0.5 hover:border-foreground/40 hover:bg-muted/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground"
              >
                <div className="flex items-start justify-between">
                  <Icon className="h-5 w-5 text-muted-foreground transition-colors group-hover:text-foreground" />
                  <ArrowUpRight
                    className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                    aria-hidden
                  />
                </div>
                <div>
                  <h3 className="text-base font-semibold leading-tight">{label}</h3>
                  <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    {count} {count === 1 ? 'check' : 'checks'}
                  </p>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </Link>
            </MotionChild>
          ))}
        </ul>
      </div>
    </MotionSection>
  );
}
