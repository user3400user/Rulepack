/**
 * Small metadata maps used across the library UI.
 *
 * The DB schema keeps `category` and `skill_level` as free-form strings; this file
 * is the single place where we map those strings → labels, colors, and heuristic
 * durations so we don't scatter magic strings across components.
 */

export const ALL_CATEGORIES = [
  'security',
  'memory',
  'rules',
  'commands',
  'hooks',
  'mcp',
  'settings',
  'anti-patterns',
] as const;

export type Category = (typeof ALL_CATEGORIES)[number] | (string & {});

export const ALL_DIFFICULTIES = ['beginner', 'intermediate', 'advanced'] as const;
export type Difficulty = (typeof ALL_DIFFICULTIES)[number];

export interface CategoryMeta {
  label: string;
  /** Short description used in the category filter tooltip / empty states. */
  hint: string;
  /** Tailwind classes for the accent chip. */
  accent: string;
}

export const CATEGORY_META: Record<string, CategoryMeta> = {
  security: {
    label: 'Security',
    hint: 'Sandbox, secret-scanning, guardrails',
    accent: 'bg-score-critical/10 text-score-critical border-score-critical/20',
  },
  memory: {
    label: 'Memory',
    hint: 'CLAUDE.md discipline, context preservation',
    accent: 'bg-score-low/10 text-score-low border-score-low/20',
  },
  rules: {
    label: 'Rules',
    hint: 'Anti-patterns, style, boundaries',
    accent: 'bg-score-medium/10 text-score-medium border-score-medium/20',
  },
  commands: {
    label: 'Commands',
    hint: 'Slash commands with output contracts',
    accent: 'bg-score-good/10 text-score-good border-score-good/20',
  },
  hooks: {
    label: 'Hooks',
    hint: 'SessionStart, PreToolUse, PreCompact',
    accent: 'bg-[#7c3aed]/10 text-[#7c3aed] border-[#7c3aed]/20',
  },
  mcp: {
    label: 'MCP',
    hint: 'MCP servers with fallback logic',
    accent: 'bg-[#0891b2]/10 text-[#0891b2] border-[#0891b2]/20',
  },
  settings: {
    label: 'Settings',
    hint: 'settings.json, env, permissions',
    accent: 'bg-muted text-muted-foreground border-border',
  },
  'anti-patterns': {
    label: 'Anti-patterns',
    hint: 'What to stop doing',
    accent: 'bg-score-critical/10 text-score-critical border-score-critical/20',
  },
};

export function categoryMeta(category: string): CategoryMeta {
  return (
    CATEGORY_META[category] ?? {
      label: category,
      hint: 'Solution category',
      accent: 'bg-muted text-muted-foreground border-border',
    }
  );
}

/**
 * Heuristic: estimate install+verify time based on category + skill level.
 * Until we store explicit durations, this keeps the UI honest without guessing wildly.
 */
export function estimateDurationMinutes(category: string, skill: string): number {
  const base =
    category === 'security' || category === 'mcp' ? 10 : category === 'hooks' ? 8 : 5;
  const bump = skill === 'advanced' ? 10 : skill === 'intermediate' ? 5 : 0;
  return base + bump;
}

export function difficultyDotClass(skill: string): string {
  switch (skill) {
    case 'beginner':
      return 'bg-score-good';
    case 'intermediate':
      return 'bg-score-medium';
    case 'advanced':
      return 'bg-score-critical';
    default:
      return 'bg-muted-foreground';
  }
}

export function difficultyLabel(skill: string): string {
  if (skill === 'beginner') return 'Beginner';
  if (skill === 'intermediate') return 'Intermediate';
  if (skill === 'advanced') return 'Advanced';
  return skill;
}
