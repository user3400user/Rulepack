import { z } from 'zod';

const MAX_FILES = 50;
const MAX_FILE_BYTES = 256 * 1024; // 256KB per file
const MAX_TOTAL_BYTES = 2 * 1024 * 1024; // 2MB total

const GithubContentSchema = z.array(
  z.object({
    type: z.enum(['file', 'dir', 'symlink', 'submodule']),
    name: z.string(),
    path: z.string(),
    size: z.number(),
    download_url: z.string().url().nullable(),
  }),
);

/**
 * Fetch a Claude Code setup from a public GitHub repo.
 *
 * Accepts: "owner/repo", "owner/repo#branch", "owner/repo/path#branch"
 * Default: looks in .claude/ directory + CLAUDE.md at root.
 *
 * Uses GitHub's contents API. Public only — no auth for Phase 1.
 */
export async function fetchGithubClaudeDir(sourceRef: string): Promise<Map<string, string>> {
  const { owner, repo, ref, path } = parseRef(sourceRef);

  const files = new Map<string, string>();
  let totalBytes = 0;

  // 1. CLAUDE.md at root (optional)
  const claudeMd = await fetchSingleFile(owner, repo, ref, 'CLAUDE.md');
  if (claudeMd) {
    totalBytes += claudeMd.byteLength;
    files.set('CLAUDE.md', claudeMd.content);
  }

  // 2. .claude/ tree (mandatory)
  const tree = await listDir(owner, repo, ref, path);
  for (const entry of tree) {
    if (files.size >= MAX_FILES) break;
    if (totalBytes >= MAX_TOTAL_BYTES) break;
    if (entry.type !== 'file' || !entry.download_url) continue;
    if (entry.size > MAX_FILE_BYTES) continue;

    const content = await downloadFile(entry.download_url);
    if (!content) continue;

    totalBytes += content.byteLength;
    files.set(entry.path, content.content);
  }

  return files;
}

interface ParsedRef {
  owner: string;
  repo: string;
  ref: string | null;
  path: string;
}

function parseRef(sourceRef: string): ParsedRef {
  // Pattern: owner/repo[/path][#ref]
  const [main, ref] = sourceRef.split('#');
  const parts = main?.split('/') ?? [];
  if (!parts[0] || !parts[1]) {
    throw new Error(`Invalid GitHub source: ${sourceRef}`);
  }
  const [owner, repo, ...rest] = parts;
  const path = rest.length > 0 ? rest.join('/') : '.claude';
  return { owner, repo, ref: ref ?? null, path };
}

async function listDir(
  owner: string,
  repo: string,
  ref: string | null,
  path: string,
): Promise<z.infer<typeof GithubContentSchema>> {
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}${ref ? `?ref=${ref}` : ''}`;
  const response = await fetch(url, {
    headers: { Accept: 'application/vnd.github.v3+json' },
  });
  if (!response.ok) {
    if (response.status === 404) return [];
    throw new Error(`GitHub API: HTTP ${response.status}`);
  }
  const data = await response.json();
  return GithubContentSchema.parse(data);
}

async function fetchSingleFile(
  owner: string,
  repo: string,
  ref: string | null,
  path: string,
): Promise<{ content: string; byteLength: number } | null> {
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}${ref ? `?ref=${ref}` : ''}`;
  const response = await fetch(url, {
    headers: { Accept: 'application/vnd.github.v3+json' },
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { content?: string; encoding?: string };
  if (!data.content || data.encoding !== 'base64') return null;
  const content = Buffer.from(data.content, 'base64').toString('utf-8');
  return { content, byteLength: content.length };
}

async function downloadFile(url: string): Promise<{ content: string; byteLength: number } | null> {
  const response = await fetch(url);
  if (!response.ok) return null;
  const content = await response.text();
  return { content, byteLength: content.length };
}
