import { mkdir, writeFile, readFile, stat, readdir } from 'node:fs/promises';
import { createReadStream, createWriteStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, join, dirname, relative } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { extract } from 'tar';
import { tmpdir } from 'node:os';
import chalk from 'chalk';
import ora, { type Ora } from 'ora';
import { verifyLicense, type LicenseVerifyResponse } from './license.js';
import { CLI_VERSION, TELEMETRY_DISABLED, API_BASE_URL } from './config.js';

export interface InstallOptions {
  kitSlug: string;
  licenseKey: string;
  targetDir: string;
  language: string;
  mergeStrategy: 'merge' | 'overwrite' | 'abort';
  dryRun: boolean;
  allowTelemetry: boolean;
}

export interface InstallResult {
  success: boolean;
  filesWritten: string[];
  filesSkipped: string[];
  conflicts: string[];
  license: LicenseVerifyResponse;
}

export async function installKit(opts: InstallOptions): Promise<InstallResult> {
  const spinner = ora(`Verifying license for ${chalk.bold(opts.kitSlug)}…`).start();

  const license = await verifyLicense(opts.kitSlug, opts.licenseKey).catch((err) => {
    spinner.fail(`License check failed: ${err.message}`);
    throw err;
  });

  if (!license.valid || !license.tarball_url || !license.tarball_sha256) {
    spinner.fail(`License invalid: ${license.reason ?? 'unknown reason'}`);
    throw new Error('Invalid license');
  }

  spinner.succeed(`License valid — ${chalk.bold(license.kit_name)} v${license.version}`);

  const tarballPath = await downloadAndVerify(license.tarball_url, license.tarball_sha256, spinner);

  const target = resolve(opts.targetDir);
  const claudeDir = join(target, '.claude');
  await mkdir(claudeDir, { recursive: true });

  const tmpExtract = await mkdir(join(tmpdir(), `rulepack-${Date.now()}`), { recursive: true });
  await extract({ file: tarballPath, cwd: tmpExtract! });

  const filesWritten: string[] = [];
  const filesSkipped: string[] = [];
  const conflicts: string[] = [];

  const planned = await walkFiles(tmpExtract!);

  for (const src of planned) {
    const rel = relative(tmpExtract!, src);
    const dst = join(target, rel);
    const exists = await fileExists(dst);

    if (exists) {
      if (opts.mergeStrategy === 'abort') {
        throw new Error(`File exists and merge-strategy=abort: ${rel}`);
      }
      if (opts.mergeStrategy === 'merge') {
        conflicts.push(rel);
        if (!opts.dryRun) {
          // simple merge: keep existing, write kit file as .rulepack.<file> for manual inspection
          const alt = dst + '.rulepack-new';
          await mkdir(dirname(alt), { recursive: true });
          await writeFile(alt, await readFile(src));
        }
        filesSkipped.push(rel);
        continue;
      }
      if (opts.mergeStrategy === 'overwrite') {
        if (!opts.dryRun) {
          await mkdir(dirname(dst), { recursive: true });
          await writeFile(dst, await readFile(src));
        }
        filesWritten.push(rel);
        continue;
      }
    }

    if (!opts.dryRun) {
      await mkdir(dirname(dst), { recursive: true });
      await writeFile(dst, await readFile(src));
    }
    filesWritten.push(rel);
  }

  // Update/create rulepack.lock.json
  if (!opts.dryRun) {
    const lockPath = join(target, 'rulepack.lock.json');
    const existingLock = (await readFile(lockPath, 'utf-8').catch(() => '{}')) ?? '{}';
    const lock = JSON.parse(existingLock) as Record<string, unknown>;
    const kits = (lock.kits as Record<string, unknown>) ?? {};
    kits[opts.kitSlug] = {
      version: license.version,
      installed_at: new Date().toISOString(),
      files: filesWritten,
    };
    lock.kits = kits;
    lock.cli_version = CLI_VERSION;
    await writeFile(lockPath, JSON.stringify(lock, null, 2));
  }

  if (opts.allowTelemetry && !TELEMETRY_DISABLED) {
    await postTelemetry({
      event: 'install_success',
      kit_slug: opts.kitSlug,
      version: license.version,
      files_written: filesWritten.length,
      files_skipped: filesSkipped.length,
      conflicts: conflicts.length,
      dry_run: opts.dryRun,
    }).catch(() => {
      /* ignore — telemetry is best-effort */
    });
  }

  return { success: true, filesWritten, filesSkipped, conflicts, license };
}

async function downloadAndVerify(url: string, expectedSha: string, spinner: Ora): Promise<string> {
  spinner.start('Downloading kit…');

  const response = await fetch(url);
  if (!response.ok || !response.body) {
    spinner.fail(`Download failed: HTTP ${response.status}`);
    throw new Error('Download failed');
  }

  const tmpPath = join(tmpdir(), `rulepack-${Date.now()}.tar.gz`);
  const fileStream = createWriteStream(tmpPath);
  await pipeline(response.body as unknown as NodeJS.ReadableStream, fileStream);

  const actualSha = await sha256File(tmpPath);
  if (actualSha !== expectedSha) {
    spinner.fail(`Checksum mismatch: expected ${expectedSha.slice(0, 8)}, got ${actualSha.slice(0, 8)}`);
    throw new Error('Checksum validation failed');
  }

  spinner.succeed('Kit downloaded and verified.');
  return tmpPath;
}

async function sha256File(path: string): Promise<string> {
  const hash = createHash('sha256');
  await pipeline(createReadStream(path), hash);
  return hash.digest('hex');
}

async function fileExists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function walkFiles(root: string): Promise<string[]> {
  const found: string[] = [];
  async function walk(dir: string) {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const e of entries) {
      const full = join(dir, e.name);
      if (e.isDirectory()) await walk(full);
      else if (e.isFile()) found.push(full);
    }
  }
  await walk(root);
  return found;
}

async function postTelemetry(payload: Record<string, unknown>): Promise<void> {
  await fetch(`${API_BASE_URL}/telemetry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cli_version: CLI_VERSION, ...payload }),
  });
}
