import { readFile, access, stat } from 'node:fs/promises';
import { constants } from 'node:fs';
import { resolve, join } from 'node:path';
import chalk from 'chalk';

export interface DoctorOptions {
  targetDir: string;
  /** When true, exits with non-zero for warnings (not just errors). Useful in CI. */
  strict?: boolean;
}

interface LockKit {
  version: string;
  installed_at: string;
  files: string[];
}

interface CheckSummary {
  errors: string[];
  warnings: string[];
  checkedFiles: number;
}

/**
 * Verify a user's `.claude/` install is structurally sound.
 * - rulepack.lock.json parses
 * - every file it references exists
 * - hooks are executable
 * - settings.json is valid JSON
 * - no stray .rulepack-new conflict files left unmerged
 */
export async function runDoctor(opts: DoctorOptions): Promise<number> {
  const target = resolve(opts.targetDir);
  const lockPath = join(target, 'rulepack.lock.json');

  console.log(chalk.dim(`Doctor · checking ${target}`));

  let ok = true;
  try {
    await access(lockPath, constants.R_OK);
  } catch {
    console.log();
    console.log(chalk.yellow('  ⚠'), chalk.bold('No rulepack.lock.json — nothing installed yet.'));
    console.log(chalk.dim('  fix: run `rulepack install <kit>` or check you are in the project root.'));
    return 0;
  }

  let lock: { kits?: Record<string, LockKit>; cli_version?: string };
  try {
    lock = JSON.parse(await readFile(lockPath, 'utf-8'));
  } catch (err) {
    console.log();
    console.log(chalk.red('  ✗'), chalk.bold('rulepack.lock.json is not valid JSON'));
    console.log(chalk.dim('  fix:', err instanceof Error ? err.message : String(err)));
    return 1;
  }

  const kitEntries = Object.entries(lock.kits ?? {});
  if (kitEntries.length === 0) {
    console.log();
    console.log(chalk.yellow('  ⚠'), 'Lockfile present but no kits recorded.');
    return 0;
  }

  const totals: CheckSummary = { errors: [], warnings: [], checkedFiles: 0 };

  for (const [slug, meta] of kitEntries) {
    const kitSummary: CheckSummary = { errors: [], warnings: [], checkedFiles: 0 };
    console.log();
    console.log(chalk.bold(`${slug}@${meta.version}`), chalk.dim(`installed ${meta.installed_at?.slice(0, 10)}`));

    for (const rel of meta.files) {
      kitSummary.checkedFiles += 1;
      const full = join(target, rel);

      try {
        await access(full, constants.R_OK);
      } catch {
        kitSummary.errors.push(`missing: ${rel}`);
        continue;
      }

      if (rel.endsWith('.sh')) {
        try {
          await access(full, constants.X_OK);
        } catch {
          kitSummary.warnings.push(`not executable: ${rel}  (fix: chmod +x ${rel})`);
        }
      }

      if (rel.endsWith('settings.json') || rel.endsWith('.json')) {
        try {
          JSON.parse(await readFile(full, 'utf-8'));
        } catch (err) {
          kitSummary.errors.push(
            `invalid JSON: ${rel}  (${err instanceof Error ? err.message : String(err)})`,
          );
        }
      }

      if (rel.endsWith('.md') || rel.endsWith('.mdx')) {
        const size = (await stat(full)).size;
        if (size === 0) kitSummary.warnings.push(`empty file: ${rel}`);
      }
    }

    // Unmerged .rulepack-new conflict files?
    const conflictFiles = meta.files
      .map((f) => `${f}.rulepack-new`)
      .filter(Boolean);
    for (const cand of conflictFiles) {
      const full = join(target, cand);
      try {
        await access(full, constants.R_OK);
        kitSummary.warnings.push(
          `unmerged conflict file present: ${cand}  (review and delete when done)`,
        );
      } catch {
        // expected — no conflict file
      }
    }

    printKitReport(kitSummary);
    totals.errors.push(...kitSummary.errors);
    totals.warnings.push(...kitSummary.warnings);
    totals.checkedFiles += kitSummary.checkedFiles;
    if (kitSummary.errors.length > 0) ok = false;
  }

  console.log();
  if (totals.errors.length === 0 && totals.warnings.length === 0) {
    console.log(
      chalk.green('✓'),
      chalk.bold(`Healthy. ${totals.checkedFiles} files checked across ${kitEntries.length} kit${kitEntries.length === 1 ? '' : 's'}.`),
    );
    return 0;
  }

  console.log(
    totals.errors.length > 0 ? chalk.red('✗') : chalk.yellow('⚠'),
    chalk.bold(
      `${totals.errors.length} error${totals.errors.length === 1 ? '' : 's'}, ${totals.warnings.length} warning${totals.warnings.length === 1 ? '' : 's'}.`,
    ),
  );

  if (totals.errors.length > 0) {
    console.log(
      chalk.dim(
        `  hint: re-run the install with --merge=overwrite to replace missing files, or reach out at support@rulepack.io`,
      ),
    );
  }

  if (opts.strict && totals.warnings.length > 0) return 1;
  return totals.errors.length > 0 ? 1 : 0;
  void ok;
}

function printKitReport(s: CheckSummary): void {
  if (s.errors.length === 0 && s.warnings.length === 0) {
    console.log(chalk.green('  ✓'), `${s.checkedFiles} files present, hooks executable, JSON valid.`);
    return;
  }
  for (const err of s.errors) {
    console.log(chalk.red('  ✗'), err);
  }
  for (const warn of s.warnings) {
    console.log(chalk.yellow('  ⚠'), warn);
  }
}
