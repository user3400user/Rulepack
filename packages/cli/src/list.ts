import { readFile, stat } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import chalk from 'chalk';
import { CLI_VERSION } from './config.js';

export interface ListOptions {
  targetDir: string;
}

interface LockKit {
  version: string;
  installed_at: string;
  files: string[];
}

interface LockSolution {
  version: string;
  installed_at: string;
  files: string[];
}

interface Lockfile {
  cli_version?: string;
  kits?: Record<string, LockKit>;
  solutions?: Record<string, LockSolution>;
}

export async function listInstalled(opts: ListOptions): Promise<void> {
  const lockPath = join(resolve(opts.targetDir), 'rulepack.lock.json');
  let lock: Lockfile;

  try {
    lock = JSON.parse(await readFile(lockPath, 'utf-8')) as Lockfile;
  } catch {
    console.log();
    console.log(chalk.yellow('  ⚠ No rulepack.lock.json in this directory.'));
    console.log(chalk.dim(`    fix: run ${chalk.cyan('rulepack install <kit>')} in your project root.`));
    return;
  }

  const stats = await stat(lockPath);
  const kits = Object.entries(lock.kits ?? {});
  const solutions = Object.entries(lock.solutions ?? {});
  const totalFiles = [
    ...Object.values(lock.kits ?? {}).flatMap((k) => k.files),
    ...Object.values(lock.solutions ?? {}).flatMap((s) => s.files),
  ].length;

  console.log();
  console.log(chalk.dim('Lockfile'), chalk.dim(lockPath));
  console.log(
    chalk.dim(`  updated ${new Date(stats.mtime).toLocaleString()} · CLI v${CLI_VERSION}${lock.cli_version && lock.cli_version !== CLI_VERSION ? chalk.yellow(` (installed with v${lock.cli_version})`) : ''}`),
  );

  if (kits.length > 0) {
    console.log();
    console.log(chalk.bold(`Kits (${kits.length})`));
    const maxSlug = Math.max(...kits.map(([s]) => s.length));
    for (const [slug, meta] of kits) {
      const date = formatDate(meta.installed_at);
      console.log(
        `  ${chalk.green('✓')} ${slug.padEnd(maxSlug)}  ${chalk.dim(`v${meta.version}`)}  ${chalk.dim(`${date} · ${meta.files.length} files`)}`,
      );
    }
  }

  if (solutions.length > 0) {
    console.log();
    console.log(chalk.bold(`Solutions (${solutions.length})`));
    const maxId = Math.max(...solutions.map(([s]) => s.length));
    for (const [id, meta] of solutions) {
      const date = formatDate(meta.installed_at);
      console.log(
        `  ${chalk.green('✓')} ${id.padEnd(maxId)}  ${chalk.dim(`v${meta.version}`)}  ${chalk.dim(`${date} · ${meta.files.length} files`)}`,
      );
    }
  }

  if (kits.length === 0 && solutions.length === 0) {
    console.log();
    console.log(chalk.yellow('  ⚠ Nothing installed yet via rulepack.'));
    console.log(chalk.dim(`    run ${chalk.cyan('rulepack install security-baseline')} to start.`));
    return;
  }

  console.log();
  console.log(
    chalk.dim(
      `  ${totalFiles} files tracked · run ${chalk.cyan('rulepack doctor')} to verify integrity`,
    ),
  );
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
}
