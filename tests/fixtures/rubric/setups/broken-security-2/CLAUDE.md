# Broken-Security-2 Setup

Intentionally bad Claude Code setup — complementary to `broken-security` but targeting
different SEC checks for broader TPR coverage.

## Expected findings

- SEC-07 (`rm -rf` with unquoted variable path, no absolute-prefix guard)
- SEC-08 (PreToolUse hook performs outbound network call)
- SEC-09 (settings.json `env` block ships a plaintext API key)
