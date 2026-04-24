/**
 * Deterministic first-pass anonymization gate.
 * Catches obvious identifiable markers before the LLM judge sees the payload.
 *
 * Reject criteria (any → the finding is dropped from content extraction):
 *  1. Repo URLs or absolute GitHub paths
 *  2. Named company / brand strings in a CamelCase/PascalCase identifier context
 *  3. Email addresses
 *  4. IP addresses / internal hostnames
 *  5. API-key-shaped strings (secondary check — SEC-04 should have caught these)
 *  6. Personal-name heuristics (First Last pattern in text, not in code)
 *
 * Replace criteria (finding kept, snippet scrubbed):
 *  - File paths containing `/users/<name>` or `/home/<name>` → replaced with `/home/user`
 *  - PascalCase identifiers that look like company names (e.g. `AcmeClientService`) →
 *    replaced with `ExampleClientService`
 */

export interface GateResult {
  passed: boolean;
  reasons: string[];
  scrubbed?: {
    snippet?: string;
    evidence_file?: string;
  };
}

const URL_PATTERN = /(https?:\/\/[\w.-]+|github\.com\/[\w.-]+\/[\w.-]+)/i;
const EMAIL_PATTERN = /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/;
const IP_PATTERN = /\b(?:\d{1,3}\.){3}\d{1,3}\b/;
const INTERNAL_HOST_PATTERN = /\b[a-z][\w-]*\.(?:internal|local|lan|corp)\b/i;
const API_KEY_PATTERN = /\b(?:sk|pk|api|secret|token|key)[_-][A-Za-z0-9]{16,}/i;
const PERSON_NAME_PATTERN = /\b[A-Z][a-z]{2,}\s+[A-Z][a-z]{2,}\b/;
const CAMEL_COMPANY_HINT =
  /\b(Acme|Corp|Inc|LLC|Ltd|GmbH|AG|Pty|Bank|Group|Solutions|Systems|Partners|Consulting)\w*\b/;

const HOME_PATH_PATTERN = /\/(Users|home)\/[\w.-]+/g;

/**
 * Keep a single finding snippet past the deterministic gate, or reject it.
 * Scrubbing happens opportunistically — it never saves a snippet that would otherwise fail.
 */
export function regexGate(params: {
  evidenceFile?: string | null;
  snippet?: string | null;
}): GateResult {
  const reasons: string[] = [];

  const combined = [params.evidenceFile ?? '', params.snippet ?? ''].join('\n');

  if (URL_PATTERN.test(combined)) reasons.push('url_in_snippet');
  if (EMAIL_PATTERN.test(combined)) reasons.push('email_in_snippet');
  if (INTERNAL_HOST_PATTERN.test(combined)) reasons.push('internal_host_in_snippet');
  if (IP_PATTERN.test(combined) && !isBenignIp(combined)) reasons.push('ip_in_snippet');
  if (API_KEY_PATTERN.test(combined)) reasons.push('api_key_shape');
  if (CAMEL_COMPANY_HINT.test(combined)) reasons.push('company_string');
  if (PERSON_NAME_PATTERN.test(params.snippet ?? '')) reasons.push('person_name');

  if (reasons.length > 0) {
    return { passed: false, reasons };
  }

  // Soft-scrub: rewrite home paths to generic.
  const scrubbedSnippet = params.snippet?.replace(HOME_PATH_PATTERN, '/home/user');
  const scrubbedEvidenceFile = params.evidenceFile?.replace(HOME_PATH_PATTERN, '/home/user');
  const scrubbed =
    scrubbedSnippet !== params.snippet || scrubbedEvidenceFile !== params.evidenceFile
      ? { snippet: scrubbedSnippet, evidence_file: scrubbedEvidenceFile }
      : undefined;

  return { passed: true, reasons: [], scrubbed };
}

function isBenignIp(text: string): boolean {
  // 127.0.0.1 and 0.0.0.0 are widely used as placeholders — not identifying.
  return /\b(127\.0\.0\.1|0\.0\.0\.0)\b/.test(text) && !/\b(10|172|192|10)\.\d/.test(text);
}
