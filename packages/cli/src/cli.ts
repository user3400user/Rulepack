import { Command } from 'commander';
import chalk from 'chalk';
import inquirer from 'inquirer';
import { installKit } from './install.js';
import { addSolution } from './add.js';
import { formatLicenseKey } from './license.js';
import { CLI_VERSION, DEFAULT_TARGET_DIR, SUPPORTED_LANGUAGES } from './config.js';

const program = new Command()
  .name('rulepack')
  .description('Rulepack CLI — install and manage Claude Code setups')
  .version(CLI_VERSION);

program
  .command('install <kit-slug>')
  .description('Install a Rulepack kit into your project')
  .option('--license <key>', 'License key (from your order email)')
  .option('--target <dir>', 'Target directory', DEFAULT_TARGET_DIR)
  .option('--language <lang>', 'Language (en|de|fr)', 'en')
  .option('--merge <strategy>', 'Strategy on conflicts: merge|overwrite|abort', 'merge')
  .option('--dry-run', 'Preview what would be installed without writing files')
  .option('--no-telemetry', 'Disable anonymous install-success telemetry')
  .option('--no-verify', 'Skip post-install doctor check')
  .action(async (kitSlug: string, cmdOpts: Record<string, unknown>) => {
    const answers = await promptMissing({
      licenseKey: cmdOpts.license as string | undefined,
      targetDir: cmdOpts.target as string,
      language: cmdOpts.language as string,
      mergeStrategy: cmdOpts.merge as string,
    });

    if (!SUPPORTED_LANGUAGES.includes(answers.language as never)) {
      printError(`Unsupported language: ${answers.language}`, {
        hint: `Supported: ${SUPPORTED_LANGUAGES.join(', ')}`,
      });
      process.exit(1);
    }

    const isDryRun = Boolean(cmdOpts.dryRun);

    try {
      const result = await installKit({
        kitSlug,
        licenseKey: formatLicenseKey(answers.licenseKey),
        targetDir: answers.targetDir,
        language: answers.language,
        mergeStrategy: answers.mergeStrategy as 'merge' | 'overwrite' | 'abort',
        dryRun: isDryRun,
        allowTelemetry: cmdOpts.telemetry !== false,
      });

      printInstallSuccess({
        kitName: result.license.kit_name,
        kitSlug,
        version: result.license.version,
        filesWritten: result.filesWritten.length,
        conflicts: result.conflicts.length,
        dryRun: isDryRun,
      });

      if (!isDryRun && cmdOpts.verify !== false) {
        console.log(chalk.dim('\n  Running doctor to verify install…\n'));
        const { runDoctor } = await import('./doctor.js');
        const issues = await runDoctor({ targetDir: answers.targetDir });
        if (issues > 0) {
          console.log(
            chalk.yellow(
              `\n${issues} issue${issues === 1 ? '' : 's'} found. Check the output above or re-run:`,
            ),
          );
          console.log(chalk.cyan(`    npx rulepack doctor`));
          process.exit(1);
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      printError(message, { hint: hintForInstallError(message, kitSlug) });
      process.exit(1);
    }
  });

program
  .command('add <solution-id>')
  .description('Install a single solution from the library (Pro or kit-license required)')
  .option('--license <key>', 'Kit license key to authenticate with')
  .option('--pro-token <token>', 'Pro-tier user token')
  .option('--target <dir>', 'Target directory', DEFAULT_TARGET_DIR)
  .option('--dry-run', 'Preview what would be installed without writing files')
  .action(async (solutionId: string, cmdOpts: Record<string, unknown>) => {
    try {
      await addSolution({
        solutionId,
        licenseKey: cmdOpts.license as string | undefined,
        proToken: cmdOpts.proToken as string | undefined,
        targetDir: cmdOpts.target as string,
        dryRun: Boolean(cmdOpts.dryRun),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      printError(message, { hint: hintForAddError(message) });
      process.exit(1);
    }
  });

program
  .command('doctor')
  .description('Verify installed kits: files present, settings JSON valid, hooks executable')
  .option('--target <dir>', 'Target directory', DEFAULT_TARGET_DIR)
  .option('--strict', 'Exit non-zero on warnings (useful in CI)')
  .action(async (cmdOpts: Record<string, unknown>) => {
    const { runDoctor } = await import('./doctor.js');
    const issues = await runDoctor({
      targetDir: cmdOpts.target as string,
      strict: Boolean(cmdOpts.strict),
    });
    if (issues > 0) process.exit(1);
  });

program
  .command('list')
  .description('List installed kits + solutions in this project')
  .option('--target <dir>', 'Target directory', DEFAULT_TARGET_DIR)
  .action(async (cmdOpts: Record<string, unknown>) => {
    const { listInstalled } = await import('./list.js');
    await listInstalled({ targetDir: cmdOpts.target as string });
  });

program
  .command('update [kit-slug]')
  .description('Check for and install kit updates')
  .action(() => {
    console.log(chalk.yellow('rulepack update — not yet implemented. Available in a future release.'));
    console.log(chalk.dim('  Workaround: re-run `rulepack install <slug>` with --merge=overwrite.'));
  });

program.parseAsync(process.argv).catch((err) => {
  const message = err instanceof Error ? err.message : String(err);
  printError(message);
  process.exit(1);
});

// ---------------------------------------------------------------------------
// UX helpers — printable output + error hints
// ---------------------------------------------------------------------------

interface InstallSuccessFormat {
  kitName: string;
  kitSlug: string;
  version: string;
  filesWritten: number;
  conflicts: number;
  dryRun: boolean;
}

function printInstallSuccess(s: InstallSuccessFormat): void {
  const mode = s.dryRun ? chalk.yellow(' [DRY RUN]') : '';
  console.log();
  console.log(
    chalk.green('✓'),
    `${chalk.bold(s.kitName)} v${s.version}${mode} installed.`,
  );
  console.log(chalk.dim(`  ${s.filesWritten} files written into .claude/`));
  if (s.conflicts > 0) {
    console.log(
      chalk.yellow(
        `  ${s.conflicts} conflict${s.conflicts === 1 ? '' : 's'} — kept your existing files, saved new versions as *.rulepack-new`,
      ),
    );
    console.log(chalk.dim('  Review the .rulepack-new files and merge manually if needed.'));
  }

  if (s.dryRun) {
    console.log(
      chalk.dim(`\n  Re-run without ${chalk.cyan('--dry-run')} to actually install.`),
    );
    return;
  }

  console.log();
  console.log(chalk.bold('  What next'));
  console.log(
    `    1. ${chalk.cyan('git diff .claude/')}  ${chalk.dim('— review what changed')}`,
  );
  console.log(
    `    2. ${chalk.cyan('rulepack doctor')}   ${chalk.dim('— verify the install')}`,
  );
  console.log(
    `    3. ${chalk.cyan('open https://rulepack.io/review')}  ${chalk.dim('— run a free review to see the impact')}`,
  );
  console.log();
  console.log(chalk.dim(`  Kit docs: https://rulepack.io/kits/${s.kitSlug}`));
}

function printError(message: string, opts: { hint?: string } = {}): void {
  console.log();
  console.error(chalk.red('✗'), message);
  if (opts.hint) {
    console.error(chalk.dim(`  fix: ${opts.hint}`));
  }
}

function hintForInstallError(message: string, kitSlug: string): string | undefined {
  const lc = message.toLowerCase();
  if (lc.includes('license') && lc.includes('invalid')) {
    return `check your order email for the license key, or re-issue at https://rulepack.io/dashboard/kits`;
  }
  if (lc.includes('license') && lc.includes('expired')) {
    return `contact support@rulepack.io to renew — we usually re-issue within an hour during working days`;
  }
  if (lc.includes('checksum')) {
    return `delete any cached install and re-run. If this persists, report at support@rulepack.io`;
  }
  if (lc.includes('download failed') || lc.includes('http')) {
    return `check your internet connection, or open https://rulepack.io/api/health to confirm our API is up`;
  }
  if (lc.includes('abort')) {
    return `re-run with ${chalk.cyan('--merge=merge')} to keep your existing files`;
  }
  if (lc.includes('enoent') || lc.includes('no such file')) {
    return `make sure you're running from your project's root (the directory containing .claude/)`;
  }
  if (lc.includes('kit') && lc.includes('not found')) {
    return `confirm the slug at https://rulepack.io/kits — current: '${kitSlug}'`;
  }
  return `full error above · support@rulepack.io`;
}

function hintForAddError(message: string): string | undefined {
  const lc = message.toLowerCase();
  if (lc.includes('license') || lc.includes('token') || lc.includes('auth')) {
    return `pass --license <key> or --pro-token <token>, or buy the corresponding kit first`;
  }
  if (lc.includes('solution') && lc.includes('not found')) {
    return `browse the library at https://rulepack.io/dashboard/library`;
  }
  return undefined;
}

async function promptMissing(values: {
  licenseKey: string | undefined;
  targetDir: string;
  language: string;
  mergeStrategy: string;
}): Promise<Required<typeof values>> {
  const questions: Parameters<typeof inquirer.prompt>[0] = [];

  if (!values.licenseKey) {
    questions.push({
      type: 'input',
      name: 'licenseKey',
      message: 'License key (check your order email):',
      validate: (v: string) => (v.trim().length > 8 ? true : 'License key looks too short'),
    });
  }
  if (values.targetDir === DEFAULT_TARGET_DIR) {
    questions.push({
      type: 'input',
      name: 'targetDir',
      message: 'Target directory:',
      default: DEFAULT_TARGET_DIR,
    });
  }
  if (values.language === 'en') {
    questions.push({
      type: 'list',
      name: 'language',
      message: 'Language for docs/comments:',
      choices: SUPPORTED_LANGUAGES,
      default: 'en',
    });
  }
  if (!['merge', 'overwrite', 'abort'].includes(values.mergeStrategy)) {
    questions.push({
      type: 'list',
      name: 'mergeStrategy',
      message: 'If .claude/ already exists — merge, overwrite, or abort?',
      choices: ['merge', 'overwrite', 'abort'],
      default: 'merge',
    });
  }

  const answers = questions.length > 0 ? await inquirer.prompt(questions) : {};
  return { ...values, ...answers } as Required<typeof values>;
}
