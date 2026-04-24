import {
  loadRubric,
  type RubricCheck,
  type RubricCategory,
} from '@rulepack/content-pipeline/rubric';

/**
 * Shared data module for /fixes/[slug] pages and the fixes sitemap source.
 * Delegates YAML parsing + schema validation to @rulepack/content-pipeline/rubric
 * and exposes slug-addressable, web-friendly shape on top.
 */

export interface FixEntry {
  slug: string;
  id: string;
  category: RubricCategory;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  title: string;
  description: string;
  detection: 'static' | 'llm' | 'hybrid';
  fixSummary: string;
  references?: string[];
  evidenceRule?: string;
  evidenceRequired: string[];
}

let cachedFixes: FixEntry[] | null = null;

export function slugifyFix(checkId: string, title: string): string {
  const titleSlug = title
    .toLowerCase()
    .replace(/[`"']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return `${checkId.toLowerCase()}-${titleSlug}`;
}

function toEntry(check: RubricCheck, category: RubricCategory): FixEntry {
  return {
    slug: slugifyFix(check.id, check.title),
    id: check.id,
    category,
    severity: check.severity,
    title: check.title,
    description: check.description,
    detection: check.detection,
    fixSummary: check.fix_summary,
    references: check.references,
    evidenceRule: check.evidence.rule,
    evidenceRequired: check.evidence.required,
  };
}

export async function listAllFixes(): Promise<FixEntry[]> {
  if (cachedFixes) return cachedFixes;
  const { rubric } = loadRubric();
  const categories: RubricCategory[] = [
    'security',
    'memory',
    'rules',
    'commands',
    'hooks',
    'mcp',
    'settings',
    'anti_patterns',
  ];
  const flat: FixEntry[] = [];
  for (const cat of categories) {
    for (const check of rubric[cat]) {
      flat.push(toEntry(check, cat));
    }
  }
  cachedFixes = flat;
  return flat;
}

export async function getFixBySlug(slug: string): Promise<FixEntry | null> {
  const fixes = await listAllFixes();
  return fixes.find((f) => f.slug === slug) ?? null;
}

export async function listFixesByCategory(
  category: RubricCategory,
): Promise<FixEntry[]> {
  const fixes = await listAllFixes();
  return fixes.filter((f) => f.category === category);
}

export async function relatedFixes(
  slug: string,
  limit = 4,
): Promise<FixEntry[]> {
  const current = await getFixBySlug(slug);
  if (!current) return [];
  const all = await listAllFixes();
  const same = all.filter((f) => f.category === current.category && f.slug !== slug);
  const other = all.filter(
    (f) => f.category !== current.category && f.severity === current.severity && f.slug !== slug,
  );
  return [...same, ...other].slice(0, limit);
}

export const CATEGORY_LABELS: Record<RubricCategory, string> = {
  security: 'Security',
  memory: 'Memory',
  rules: 'Rules',
  commands: 'Commands',
  hooks: 'Hooks',
  mcp: 'MCP',
  settings: 'Settings',
  anti_patterns: 'Anti-Patterns',
};

export const CATEGORY_DESCRIPTIONS: Record<RubricCategory, string> = {
  security:
    'Credentials, sandboxing, command injection, and unsafe defaults. The checks most likely to burn you.',
  memory:
    'CLAUDE.md structure, Learned Mistakes discipline, auto-memory organization.',
  rules:
    'How .claude/rules/ files are scoped, composed, and kept in-sync with the codebase they govern.',
  commands:
    'Slash commands — safety, parameterization, prompt design, and destructive-action guards.',
  hooks:
    'PreToolUse / PostToolUse lifecycle hooks and their performance and safety impact.',
  mcp: 'Model Context Protocol server configuration: auth, scoping, timeouts, provenance.',
  settings:
    'settings.json — permissions, feature flags, model routing, allowlists and denylists.',
  anti_patterns:
    'Legacy patterns and common mistakes that degrade Claude Code performance and reliability.',
};

export const SEVERITY_META: Record<
  FixEntry['severity'],
  { label: string; tone: string; color: string; bg: string; order: number }
> = {
  critical: { label: 'Critical', tone: 'red', color: 'text-red-400', bg: 'bg-red-950/30 border-red-800/40', order: 0 },
  high: { label: 'High', tone: 'orange', color: 'text-orange-400', bg: 'bg-orange-950/30 border-orange-800/40', order: 1 },
  medium: { label: 'Medium', tone: 'yellow', color: 'text-yellow-300', bg: 'bg-yellow-950/30 border-yellow-800/40', order: 2 },
  low: { label: 'Low', tone: 'blue', color: 'text-blue-300', bg: 'bg-blue-950/30 border-blue-800/40', order: 3 },
  info: { label: 'Info', tone: 'zinc', color: 'text-zinc-300', bg: 'bg-zinc-900/50 border-zinc-700/40', order: 4 },
};

export function sortFixesBySeverity<T extends { severity: FixEntry['severity'] }>(items: T[]): T[] {
  return [...items].sort((a, b) => SEVERITY_META[a.severity].order - SEVERITY_META[b.severity].order);
}
