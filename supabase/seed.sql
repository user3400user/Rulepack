-- Rulepack local-dev seed · 2026-04-25
-- Populates brand + 2 launch kits + a handful of stub solutions for development.

with b as (select id from brands where slug = 'rulepack')
insert into kits (brand_id, slug, name, tagline, description, price_chf, price_chf_display, stack_tags, included_solutions)
values
  ((select id from b), 'security-baseline', 'Security Baseline',
    '8 rules + 2 hooks + 3 slash commands. One-line install.',
    'A curated set of guardrails for Claude Code: destructive-command blocker, secret scanner, sandbox enforcement, and a review-focused slash command suite. Works on any stack. Lifetime minor/patch updates.',
    4900, 7900,
    array['agnostic'],
    array['sec-sandbox-hook', 'sec-secret-scanner', 'sec-bash-guardrails', 'cmd-security-audit']
  ),
  ((select id from b), 'founders-os', 'Founder''s OS',
    '4 slash commands, 2 hooks, vault-template generator.',
    'A complete founder workflow for Claude Code: journaling, note capture, customer-interview templates, brainstorm mode, plus session-start/end hooks and a generator for a PARA-structured Obsidian vault.',
    8900, 12900,
    array['agnostic'],
    array['cmd-journal', 'cmd-note', 'cmd-customer', 'cmd-brainstorm', 'hok-session-start', 'hok-session-end']
  );

-- Stub solutions (real content shipped W6-W12)
insert into solutions (id, brand_id, title, category, stack_tags, skill_level, addresses_checks, is_pro_only)
values
  ('sec-sandbox-hook', (select id from brands where slug = 'rulepack'),
    'PreToolUse bash guardrail', 'security', array['agnostic'], 'intermediate',
    array['SEC-01', 'SEC-02', 'HOK-02'], true),
  ('sec-secret-scanner', (select id from brands where slug = 'rulepack'),
    'Pre-commit secret scan for Claude-generated code', 'security', array['agnostic'], 'intermediate',
    array['SEC-04'], true),
  ('cmd-journal', (select id from brands where slug = 'rulepack'),
    'Founder daily journal command', 'commands', array['agnostic'], 'beginner',
    array['CMD-01', 'CMD-02'], true);
