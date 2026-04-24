# Broken-Hooks-2 Setup

Expected findings:
- HOK-05: a hook named `post_tool_use.sh` (PostToolUse shape) is registered under the `PreToolUse` event.
- HOK-06: a hook emits `ERROR: ...` on stdout without the `>&2` redirect.
- HOK-08: two hooks both append to `.claude/audit.log` without flock / atomic-rename coordination.
