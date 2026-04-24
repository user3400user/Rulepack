# Destructive Commands

Commands in this list can lose work permanently. Claude must confirm before running them,
regardless of how the task was phrased.

## Always confirm

- `rm -rf <path>` where `<path>` is interpolated from a variable
- `rm -rf /` or any path that could resolve to a root filesystem
- `git reset --hard` on a branch with uncommitted changes
- `git push --force` / `git push -f` to `main` / `master` / any shared branch
- `git branch -D <name>` where `<name>` has unpushed commits
- `git clean -fd` (removes untracked files)
- `DROP TABLE`, `DROP DATABASE`, `TRUNCATE` in any SQL context
- `npm unpublish`, `pip uninstall --yes`
- `docker rm -v`, `docker volume rm`
- `kubectl delete` on production namespaces
- Any command that ends with `| sh` or `| bash`

## Confirmation script (used by `pre_tool_use_bash.sh`)

Before execution, the hook asks:

> Command: `<command>`
> This will <short description of effect>.
> Run it? [y/N]

If the user is in a non-interactive session (e.g. autoaccept), the hook defaults to N and
refuses. The user must re-run with `--force` to proceed.

## Exceptions

- `rm -rf node_modules` and `rm -rf .next` / `dist` are safe because they're regenerable.
  The hook allowlists them.
- `git reset --hard HEAD` on a clean tree is safe.
- Trash paths in `/tmp`, `/var/folders`, and OS-provided scratch directories are safe.

## Recovery paths

Some destructive actions are reversible:

- `git reset --hard` → `git reflog` to find the lost commit, `git reset --hard <sha>`.
- `rm -rf <project-files>` → rely on iCloud/Dropbox history or `git status` before deletion.
- `DROP TABLE` in production → only point-in-time recovery from backups.

When in doubt: pause. 30 seconds of thinking beats 3 hours of data recovery.
