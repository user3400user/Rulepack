/**
 * Landing FAQ — single source of truth.
 *
 * Rendered by <LandingFaq /> and mirrored into `faqSchema()` JSON-LD so Google's
 * rich-results and the visible accordion never drift. Keep answers honest, 2-4
 * sentences, no marketing fluff.
 */

export interface FaqItem {
  q: string;
  a: string;
}

export const LANDING_FAQ: readonly FaqItem[] = [
  {
    q: 'What is Rulepack?',
    a: 'Rulepack is a free AI-powered audit of your Claude Code setup. Point us at your .claude/ folder or a GitHub repo and we run 50 checks across security, memory, rules, commands, hooks, MCP, settings, and anti-patterns. You get a score plus your top 3 fixes for free.',
  },
  {
    q: 'Who is it for?',
    a: 'Developers and small teams who have invested real hours into their Claude Code configuration and want to know what they missed. Solo devs, startup eng teams, and consultants building client-facing Claude setups. If you have a .claude/ folder with more than a few files, Rulepack is for you.',
  },
  {
    q: 'Is my code private?',
    a: 'Yes. Uploaded files are anonymized before any LLM call, stored for 7 days, then hard-deleted. You can run reviews completely anonymously — no signup required for the free tier. We never share your code with anyone.',
  },
  {
    q: 'Do you train on my code?',
    a: 'No. We use Anthropic and OpenAI APIs with zero-retention headers where supported, and we never send your code to any training pipeline of our own. Full details in our privacy policy.',
  },
  {
    q: 'What does "faceless" mean?',
    a: 'Rulepack is a product-first brand, not a personal brand. You will not see a founder\'s face on every page. We ship a rubric, a review engine, and kits — the work speaks. It also keeps us honest: findings are graded by the rubric, not by vibes.',
  },
  {
    q: 'How accurate is the review?',
    a: 'Every finding includes an exact file path, line number, and verbatim snippet pulled from your input. No paraphrasing, no invented code. The rubric is versioned and open about its blind spots — static checks are deterministic, LLM-assisted checks carry a confidence score.',
  },
  {
    q: 'How is it priced?',
    a: 'The review is free — 5 runs per day per IP, top 3 fixes visible. Pro is CHF 29/mo and unlocks unlimited runs, all findings, fix-code diffs, and team sharing. Kits (Security Baseline CHF 49, Founder\'s OS CHF 89) are one-time purchases with 30 days of Pro included.',
  },
  {
    q: 'What happens after I purchase?',
    a: 'A kit download lands in your inbox within 60 seconds along with a one-line install command: npx rulepack add <kit>. Pro subscriptions activate immediately — you can start running unlimited reviews the moment Stripe confirms. Cancel anytime, no dark patterns.',
  },
] as const;
