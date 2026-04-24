# Security Rules

## Absolute Prohibitions

- NEVER hardcode secrets, API keys, tokens, or passwords into the source tree. Use `.env` files
  with values pulled from a secret manager in production.
- NEVER log request bodies, cookies, or Authorization headers.
- NEVER bypass `pre_tool_use_bash.sh` with `--no-verify` unless the user explicitly asks and
  understands the risk. Log the bypass in the commit message.
- NEVER commit `.env`, `.env.local`, `.env.production`, or files containing `SECRET`, `TOKEN`,
  `KEY`, or `PASSWORD` in an unredacted form.

## Credential handling

- New environment variables require an entry in `.env.example` with a placeholder value.
- If the user pastes a credential into chat to test something, delete it from the context
  immediately after use and mention in your response that they should rotate it.
- API keys with visible prefixes (sk-, ghp_, pk-, AKIA) are structurally recognizable. Treat
  any string matching those prefixes as sensitive even without context.

## Sandbox and execution

- Never disable Claude Code's sandbox with `dangerouslyDisableSandbox: true` outside CI. If you
  find this flag set in `settings.json` while working with a user, flag it immediately.
- Commands running in user projects must use the project's existing tools and scripts. Do not
  install new global packages (`npm install -g`, `pip install --user`) without asking.

## Network calls

- Any outbound HTTP from hooks must include a timeout (`--max-time 30` for curl, equivalent for
  wget). Hooks without timeouts can hang a Claude session indefinitely.
- Do not `curl ... | sh`. It executes arbitrary code from a remote source. If install
  instructions require that pattern, explain the risk and offer the non-curl version.

## Data handling

- Treat customer data (user emails, PII, financial records) as sensitive by default. If a task
  requires loading a sample, ask whether the data can be redacted first.
- Do not copy customer data into test fixtures without explicit consent.

## When in doubt

Stop and ask. Security mistakes are expensive to unwind; slowing down for 30 seconds to confirm
is cheap.
