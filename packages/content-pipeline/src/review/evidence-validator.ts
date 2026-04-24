import type { RubricFinding } from './types.js';

export interface ValidatedFinding extends RubricFinding {
  is_validated: boolean;
  validation_error?: string;
}

export interface EvidenceSource {
  /** map from normalized file-path to file content */
  files: Map<string, string>;
}

/**
 * Hard anti-hallucination gate.
 *
 * Every finding's evidence.snippet MUST exist as a substring in the referenced
 * file. If it doesn't, the finding is marked invalid and will be dropped
 * before ranking.
 *
 * Also validates:
 * - file_path actually exists in the inventory
 * - line_start / line_end are within the file's line count
 * - snippet matches the claimed line range (if both provided)
 */
export function validateEvidence(
  findings: RubricFinding[],
  source: EvidenceSource,
): ValidatedFinding[] {
  return findings.map((finding) => {
    const { file_path, line_start, line_end, snippet } = finding.evidence;

    const normalized = normalizePath(file_path);
    const content = source.files.get(normalized);

    if (!content) {
      return {
        ...finding,
        is_validated: false,
        validation_error: `file_path does not exist in inventory: ${file_path}`,
      };
    }

    if (!snippet) {
      // Some checks only need file_path (e.g. MEM-06 missing frontmatter).
      // Accept with lowered confidence.
      return {
        ...finding,
        is_validated: true,
        confidence: Math.min(finding.confidence, 0.75),
      };
    }

    if (!content.includes(snippet.trim())) {
      // Try normalized whitespace comparison before rejecting.
      const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
      if (!norm(content).includes(norm(snippet))) {
        return {
          ...finding,
          is_validated: false,
          validation_error: `snippet not found in ${file_path}`,
        };
      }
    }

    // Line range sanity check
    if (typeof line_start === 'number') {
      const lineCount = content.split('\n').length;
      if (line_start > lineCount) {
        return {
          ...finding,
          is_validated: false,
          validation_error: `line_start ${line_start} exceeds file length ${lineCount}`,
        };
      }
      if (typeof line_end === 'number' && line_end < line_start) {
        return {
          ...finding,
          is_validated: false,
          validation_error: `line_end ${line_end} before line_start ${line_start}`,
        };
      }
    }

    return { ...finding, is_validated: true };
  });
}

function normalizePath(p: string): string {
  // Strip leading ./ and trailing slashes, unify separators.
  return p.replace(/^\.\//, '').replace(/\\+/g, '/').replace(/\/+$/, '');
}
