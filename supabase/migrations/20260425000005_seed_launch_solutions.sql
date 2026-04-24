-- Seed the 15 launch solutions. These are metadata rows — actual files ship via
-- packages/kits/build-tarballs.sh → Supabase Storage bucket `kit-releases`.

with b as (select id from brands where slug = 'rulepack')
insert into solutions (id, brand_id, title, category, stack_tags, skill_level, addresses_checks, current_version, is_pro_only, is_active)
values
  -- Security (5)
  ('sec-sandbox-hook', (select id from b), 'PreToolUse bash guardrail', 'security',
    array['agnostic'], 'intermediate', array['SEC-01','SEC-02','HOK-02'], '1.0.0', true, true),
  ('sec-secret-scanner', (select id from b), 'Pre-commit secret scan', 'security',
    array['agnostic'], 'intermediate', array['SEC-04'], '1.0.0', true, true),
  ('sec-sandbox-disabled-alert', (select id from b), 'Fail fast when dangerouslyDisableSandbox is true', 'security',
    array['agnostic'], 'beginner', array['SEC-06'], '1.0.0', true, true),
  ('sec-env-var-audit', (select id from b), 'Audit settings.env against .env.example', 'security',
    array['agnostic'], 'intermediate', array['SEC-09','SET-03'], '0.1.0', true, false),
  ('sec-mcp-auth-enforcer', (select id from b), 'MCP server config auth + timeout enforcement', 'security',
    array['agnostic'], 'advanced', array['SEC-05','MCP-02'], '0.1.0', true, false),

  -- Memory (2)
  ('mem-session-archiver', (select id from b), 'Auto-archive CLAUDE.md learnings past threshold', 'memory',
    array['agnostic'], 'intermediate', array['MEM-01','MEM-02'], '0.1.0', true, false),
  ('mem-frontmatter-validator', (select id from b), 'Ensure memory files have required frontmatter', 'memory',
    array['agnostic'], 'beginner', array['MEM-06'], '0.1.0', true, false),

  -- Rules (2)
  ('rul-anti-vibe-coding', (select id from b), 'Anti-vibe-coding rule set', 'rules',
    array['agnostic'], 'beginner', array['AP-01','RUL-05'], '1.0.0', true, true),
  ('rul-error-handling-guard', (select id from b), 'Rule against overly-defensive error handling', 'rules',
    array['typescript','python'], 'intermediate', array['RUL-05'], '0.1.0', true, false),

  -- Commands (3)
  ('cmd-journal', (select id from b), 'Founder daily journal command', 'commands',
    array['agnostic'], 'beginner', array['CMD-01','CMD-02'], '1.0.0', true, true),
  ('cmd-code-review', (select id from b), 'Structured /review command with output contract', 'commands',
    array['agnostic'], 'intermediate', array['CMD-03','CMD-04'], '0.1.0', true, false),
  ('cmd-security-audit', (select id from b), '/security-audit across the repo', 'commands',
    array['agnostic'], 'intermediate', array[]::text[], '1.0.0', true, true),

  -- Hooks (2)
  ('hok-pre-compact-snapshot', (select id from b), 'Snapshot session state before context-compact', 'hooks',
    array['agnostic'], 'intermediate', array['MEM-05'], '0.1.0', true, false),
  ('hok-session-lifecycle', (select id from b), 'session_start + session_end hook pair', 'hooks',
    array['agnostic'], 'beginner', array[]::text[], '1.0.0', true, true),

  -- MCP (1)
  ('mcp-search-fallback', (select id from b), 'MCP server with graceful-fallback logic', 'mcp',
    array['agnostic'], 'advanced', array['MCP-03'], '0.1.0', true, false)
on conflict (id) do nothing;
