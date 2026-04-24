/**
 * Deterministic decision-tree quiz. No AI, no hidden state.
 * 5 questions -> archetype + recommendation. Answers tracked in Supabase for future tuning.
 */

export interface QuizQuestion {
  id: string;
  prompt: string;
  subtext?: string;
  options: Array<{ value: string; label: string; hotkey: string; hint?: string }>;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'project',
    prompt: 'What are you building right now?',
    subtext: 'Rough bucket — we use this to match fix-packs.',
    options: [
      { value: 'web_app', label: 'A web application', hotkey: 'A' },
      { value: 'cli', label: 'A CLI tool or script', hotkey: 'B' },
      { value: 'api', label: 'A backend API', hotkey: 'C' },
      { value: 'content', label: 'Content / automation', hotkey: 'D' },
      { value: 'learning', label: 'Just learning Claude Code', hotkey: 'E' },
    ],
  },
  {
    id: 'stack',
    prompt: 'Primary stack?',
    subtext: 'We surface stack-specific checks when relevant.',
    options: [
      { value: 'typescript', label: 'TypeScript / JavaScript', hotkey: 'A' },
      { value: 'python', label: 'Python', hotkey: 'B' },
      { value: 'ruby', label: 'Ruby', hotkey: 'C' },
      { value: 'go', label: 'Go', hotkey: 'D' },
      { value: 'other', label: 'Something else / multi-stack', hotkey: 'E' },
    ],
  },
  {
    id: 'experience',
    prompt: 'How long have you used Claude Code?',
    options: [
      { value: 'less_week', label: 'Less than a week', hotkey: 'A' },
      { value: 'weeks', label: '1-4 weeks', hotkey: 'B' },
      { value: 'months', label: '1-3 months', hotkey: 'C' },
      { value: 'long', label: '3+ months', hotkey: 'D' },
    ],
  },
  {
    id: 'pain',
    prompt: 'Biggest pain right now?',
    subtext: 'Honest answer beats the diplomatic one.',
    options: [
      { value: 'config', label: 'Config is confusing', hotkey: 'A' },
      { value: 'slow', label: 'Outputs feel slow or wasteful', hotkey: 'B' },
      { value: 'bugs', label: 'Subtle bugs creep in', hotkey: 'C' },
      { value: 'security', label: 'Security worries', hotkey: 'D' },
      { value: 'starting', label: 'Just starting out', hotkey: 'E' },
    ],
  },
  {
    id: 'team',
    prompt: 'Team size?',
    options: [
      { value: 'solo', label: 'Solo', hotkey: 'A' },
      { value: 'small', label: '2-5', hotkey: 'B' },
      { value: 'mid', label: '6-20', hotkey: 'C' },
      { value: 'large', label: '20+', hotkey: 'D' },
    ],
  },
];

export type QuizAnswers = Partial<Record<(typeof QUIZ_QUESTIONS)[number]['id'], string>>;

export type ArchetypeId =
  | 'solo_hacker'
  | 'safety_first'
  | 'performance_hunter'
  | 'team_scaler'
  | 'beginner_builder'
  | 'pragmatist';

export interface Archetype {
  id: ArchetypeId;
  title: string;
  tagline: string;
  description: string;
  accent: 'orange' | 'red' | 'blue' | 'green' | 'purple' | 'zinc';
  emoji?: string;
}

export const ARCHETYPES: Record<ArchetypeId, Archetype> = {
  solo_hacker: {
    id: 'solo_hacker',
    title: 'Solo Hacker',
    tagline: 'One developer, one setup, high leverage.',
    description:
      'You ship alone or with a tiny crew. Every extra tool either pays for itself in a week or gets cut. You want sharp defaults, not a conference track.',
    accent: 'orange',
  },
  safety_first: {
    id: 'safety_first',
    title: 'Safety-First Engineer',
    tagline: 'Paranoid on purpose.',
    description:
      "You've been burned by a leaked token or a runaway hook before. You'd rather lose 30 seconds to a guard than 3 hours to an incident. Security chips and audit-logs speak to you.",
    accent: 'red',
  },
  performance_hunter: {
    id: 'performance_hunter',
    title: 'Performance Hunter',
    tagline: 'Tokens are money, latency is friction.',
    description:
      "Your .claude/ is well-lived-in. You notice when responses drift 200ms slower. You want model routing, prompt caching, and hook profiling — not more rules.",
    accent: 'blue',
  },
  team_scaler: {
    id: 'team_scaler',
    title: 'Team Scaler',
    tagline: 'What works for 1 breaks at 10.',
    description:
      "You're rolling Claude Code to a growing team. Consistency matters more than cleverness. Shared rules, enforced hooks, and something your on-call can troubleshoot at 2am.",
    accent: 'purple',
  },
  beginner_builder: {
    id: 'beginner_builder',
    title: 'Beginner Builder',
    tagline: 'New here, building fast.',
    description:
      "You're early in the Claude Code curve and don't want to learn the hard way. Start with the 3 highest-signal fixes, ignore the rest until they matter.",
    accent: 'green',
  },
  pragmatist: {
    id: 'pragmatist',
    title: 'Pragmatist',
    tagline: 'Show me what\'s actually broken.',
    description:
      'You\'re not here for a personality test. Run the review, tell you what to fix, done. Rulepack is best used as a second pair of eyes.',
    accent: 'zinc',
  },
};

export interface Recommendation {
  archetype: Archetype;
  title: string;
  reason: string;
  primary_cta?: { label: string; href: string };
  secondary_cta?: { label: string; href: string };
  tags: string[];
}

export function recommend(answers: QuizAnswers): Recommendation {
  const tags: string[] = [];
  const pain = answers.pain;
  const experience = answers.experience;
  const team = answers.team;

  // Archetype derivation — prioritized rules, first match wins.
  const archetype = deriveArchetype(answers);
  tags.push(`archetype:${archetype.id}`);

  if (pain === 'security') {
    tags.push('security', 'kit:security-baseline');
    return {
      archetype,
      title: 'Start with the Security Baseline Kit',
      reason:
        'You named security as the main worry. Security Baseline installs 8 rules, 2 hooks, and 3 slash commands in one line — plus 30 days of Pro to catch deeper issues.',
      primary_cta: { label: 'See the kit', href: '/kits/security-baseline' },
      secondary_cta: { label: 'Run free review first', href: '/review' },
      tags,
    };
  }

  if (pain === 'starting' || experience === 'less_week') {
    tags.push('beginner', 'review-first');
    return {
      archetype,
      title: 'Run the free review first',
      reason:
        "You're early. Before buying anything, let the review tell you what's already in your setup — or what's missing. Top 3 fixes come with full code. Free.",
      primary_cta: { label: 'Run free review', href: '/review' },
      secondary_cta: { label: 'Join waitlist', href: '/#waitlist' },
      tags,
    };
  }

  if (pain === 'slow') {
    tags.push('model-routing', 'performance');
    return {
      archetype,
      title: 'The Model Router Kit is on the roadmap',
      reason:
        'Sounds like your setup uses Opus for everything. The Model Router kit is coming later in 2026 — for now, the free review flags over-routing and suggests where Sonnet or Haiku would do.',
      primary_cta: { label: 'Run free review', href: '/review' },
      secondary_cta: { label: 'Notify me on Model Router', href: '/pro' },
      tags,
    };
  }

  if (team === 'solo' && (pain === 'config' || pain === 'bugs')) {
    tags.push('founders-os', 'solo');
    return {
      archetype,
      title: "Founder's OS is built for you",
      reason:
        'Solo-dev workflow: journal, note-capture, customer-interview templates, session hooks, and a vault generator. One-line install.',
      primary_cta: { label: "See Founder's OS", href: '/kits/founders-os' },
      secondary_cta: { label: 'Run free review', href: '/review' },
      tags,
    };
  }

  if (team === 'mid' || team === 'large') {
    tags.push('team', 'pro');
    return {
      archetype,
      title: 'Run the review, then upgrade to Pro',
      reason:
        'Teams of 6+ benefit more from shared, consistent rules than from a one-time kit. Run the review once on a representative setup, then Pro unlocks the full fix catalog for everyone.',
      primary_cta: { label: 'Run free review', href: '/review' },
      secondary_cta: { label: 'See Pro', href: '/pro' },
      tags,
    };
  }

  tags.push('default');
  return {
    archetype,
    title: 'Start with a free review',
    reason:
      "Your answers don't point to one hot spot. The free review is the fastest way to see what your setup actually needs — top 3 fixes, free, 60 seconds.",
    primary_cta: { label: 'Run free review', href: '/review' },
    secondary_cta: { label: 'See all kits', href: '/#kits' },
    tags,
  };
}

function deriveArchetype(answers: QuizAnswers): Archetype {
  if (answers.pain === 'security') return ARCHETYPES.safety_first;
  if (answers.pain === 'slow') return ARCHETYPES.performance_hunter;
  if (answers.team === 'mid' || answers.team === 'large') return ARCHETYPES.team_scaler;
  if (answers.pain === 'starting' || answers.experience === 'less_week') {
    return ARCHETYPES.beginner_builder;
  }
  if (answers.team === 'solo') return ARCHETYPES.solo_hacker;
  return ARCHETYPES.pragmatist;
}

export function archetypeShareText(archetype: Archetype, siteUrl = 'https://rulepack.io'): string {
  return `I'm a ${archetype.title} on Claude Code. ${archetype.tagline} Take the quiz: ${siteUrl}/quiz`;
}
