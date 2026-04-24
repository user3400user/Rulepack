import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createReadStream, createWriteStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, join, dirname } from 'node:path';
import { pipeline } from 'node:stream/promises';
import chalk from 'chalk';
import ora from 'ora';
import { API_BASE_URL } from './config.js';

export interface AddSolutionOptions {
  solutionId: string;
  licenseKey?: string;
  proToken?: string;
  targetDir: string;
  dryRun: boolean;
}

interface ManifestFile {
  path: string;
  download_url: string | null;
  checksum_sha256: string;
}

interface SolutionManifest {
  solution_id: string;
  version: string;
  title: string;
  files: ManifestFile[];
}

export async function addSolution(opts: AddSolutionOptions): Promise<void> {
  const spinner = ora(`Fetching ${chalk.bold(opts.solutionId)}…`).start();

  const response = await fetch(`${API_BASE_URL}/solutions/${opts.solutionId}/install`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      license_key: opts.licenseKey,
      pro_token: opts.proToken,
    }),
  });

  if (response.status === 402) {
    spinner.fail('Pro subscription required for this solution.');
    throw new Error('pro_required');
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    spinner.fail(`Fetch failed: ${body.error ?? response.status}`);
    throw new Error(body.error ?? 'fetch_failed');
  }

  const manifest = (await response.json()) as SolutionManifest;
  spinner.succeed(`${manifest.title} v${manifest.version} — ${manifest.files.length} files`);

  const target = resolve(opts.targetDir);

  for (const file of manifest.files) {
    if (!file.download_url) {
      console.warn(chalk.yellow(`  ⚠ ${file.path} — no download URL, skipping`));
      continue;
    }

    const destPath = join(target, file.path);
    if (opts.dryRun) {
      console.log(chalk.dim(`  [dry-run] would write ${file.path}`));
      continue;
    }

    await mkdir(dirname(destPath), { recursive: true });
    const fileSpinner = ora(`Downloading ${file.path}…`).start();

    const fileResponse = await fetch(file.download_url);
    if (!fileResponse.ok || !fileResponse.body) {
      fileSpinner.fail(`Download failed for ${file.path}`);
      continue;
    }

    await pipeline(
      fileResponse.body as unknown as NodeJS.ReadableStream,
      createWriteStream(destPath),
    );

    // Verify checksum
    const actual = await sha256File(destPath);
    if (actual !== file.checksum_sha256) {
      fileSpinner.fail(`Checksum mismatch on ${file.path}`);
      throw new Error(`checksum_mismatch:${file.path}`);
    }

    fileSpinner.succeed(file.path);
  }

  // Update rulepack.lock.json
  if (!opts.dryRun) {
    const lockPath = join(target, 'rulepack.lock.json');
    const existing = (await readFile(lockPath, 'utf-8').catch(() => '{}')) ?? '{}';
    const lock = JSON.parse(existing) as Record<string, unknown>;
    const solutions = (lock.solutions as Record<string, unknown>) ?? {};
    solutions[manifest.solution_id] = {
      version: manifest.version,
      installed_at: new Date().toISOString(),
      files: manifest.files.map((f) => f.path),
    };
    lock.solutions = solutions;
    await writeFile(lockPath, JSON.stringify(lock, null, 2));
  }

  console.log();
  console.log(chalk.green('✓'), `${manifest.title} installed.`);
}

async function sha256File(path: string): Promise<string> {
  const hash = createHash('sha256');
  await pipeline(createReadStream(path), hash);
  return hash.digest('hex');
}
