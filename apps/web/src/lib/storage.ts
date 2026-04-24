import { createServiceClient } from '@rulepack/db';
import { extract } from 'tar';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { mkdir, readdir, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { createWriteStream, createReadStream } from 'node:fs';

const MAX_FILES = 100;
const MAX_FILE_BYTES = 256 * 1024;
const MAX_TOTAL_BYTES = 5 * 1024 * 1024;

/**
 * Fetch an uploaded zip/tar from Supabase Storage and extract into an in-memory map.
 * Storage path format: "uploads/<upload_token>.tar.gz" or ".zip".
 */
export async function fetchZipFromStorage(storagePath: string): Promise<Map<string, string>> {
  const supabase = createServiceClient();

  const { data, error } = await supabase.storage.from('claude-uploads').download(storagePath);
  if (error || !data) {
    throw new Error(`Could not download upload: ${error?.message ?? 'unknown'}`);
  }

  const tmpFile = join(tmpdir(), `upload-${Date.now()}.tar.gz`);
  const tmpExtract = join(tmpdir(), `upload-extract-${Date.now()}`);
  await mkdir(tmpExtract, { recursive: true });

  await pipeline(
    Readable.fromWeb(data.stream() as unknown as ReadableStream),
    createWriteStream(tmpFile),
  );

  await extract({ file: tmpFile, cwd: tmpExtract });

  const files = new Map<string, string>();
  let totalBytes = 0;

  async function walk(dir: string) {
    if (files.size >= MAX_FILES || totalBytes >= MAX_TOTAL_BYTES) return;
    const entries = await readdir(dir, { withFileTypes: true });
    for (const e of entries) {
      if (files.size >= MAX_FILES || totalBytes >= MAX_TOTAL_BYTES) break;
      const full = join(dir, e.name);
      if (e.isDirectory()) {
        await walk(full);
        continue;
      }
      if (!e.isFile()) continue;
      const info = await stat(full);
      if (info.size > MAX_FILE_BYTES) continue;
      const content = await readFile(full, 'utf-8');
      const rel = relative(tmpExtract, full);
      files.set(rel, content);
      totalBytes += content.length;
    }
  }

  await walk(tmpExtract);

  // Cleanup
  await rm(tmpFile, { force: true });
  await rm(tmpExtract, { recursive: true, force: true });

  return files;
}
