# Broken-Memory Setup — A Big Wall of Instructions

<!-- Expected findings: MEM-01 (>10KB), MEM-06 (no frontmatter on memory file), RUL-01 (inline huge rule) -->

## Philosophy

This project should be built with the highest care and attention.
We prefer clear, maintainable code. We prefer tests. We prefer rules.

## Stack

Node.js. TypeScript. Nothing special.

## Guidance — all inline

Always be careful. Don't break things. Read the code before changing it.
Be mindful of side effects. Think before you act.

Never push to main directly. Always open a PR. Get it reviewed.
Use semantic commit messages. Be descriptive. Don't use "wip" or "fix".

Test your code. Write unit tests. Write integration tests. Don't skip tests.
If a test fails, understand why before you change it. Never delete a test to make it pass.

Handle errors properly. Don't swallow them. Log them with enough context to debug.
Use structured logging. Don't use console.log in production. Use pino or winston.

Think about performance. Don't write O(n²) when O(n log n) exists. Use profilers.
Use caches where appropriate. Don't cache what shouldn't be cached.

Secure your code. Don't log secrets. Don't hardcode API keys. Use env vars.
Validate inputs. Don't trust user data. Sanitize before rendering.

Document your code. Write JSDoc. Write README files. Update docs when code changes.
A stale README is worse than no README.

Refactor when it's cheap. Don't refactor for the sake of it. Don't refactor on green.

Use feature flags for risky changes. Roll out slowly. Monitor metrics.
Roll back fast when metrics go red.

Be kind in code reviews. Be direct but kind. Don't nitpick. Focus on substance.

---

(this file goes on and on intentionally — it's over 10KB so MEM-01 triggers. A real CLAUDE.md should split this into rules/*.md files instead of cramming everything here. The duplication with imagined rules/ files would also trigger MEM-04 if they existed.)

Repeat for volume: Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests. Write tests.

Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors. Handle errors.

Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully. Ship carefully.
