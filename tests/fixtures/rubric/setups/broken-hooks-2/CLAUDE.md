# Broken-Hooks-2 Setup

Expected findings:
- HOK-05: a hook named `wrong_event.sh` (shaped as a PostToolUse handler — parses `tool_response`) is registered under the `PreToolUse` event in settings.json.
- HOK-06: a hook emits `ERROR: ...` on stdout without the `>&2` redirect.
- HOK-08: two hooks both append to `.claude/audit.log` without flock / atomic-rename coordination.
