import { describe, it, expect } from 'vitest';
import { validateEvidence } from './evidence-validator.js';
import type { RubricFinding } from './types.js';

const base: Omit<RubricFinding, 'evidence'> = {
  check_id: 'SEC-06',
  severity: 'critical',
  title: 'dangerouslyDisableSandbox is enabled',
  reasoning: 'This disables sandbox enforcement.',
  fix_summary: 'Set to false.',
  confidence: 0.9,
};

function source(files: Record<string, string>) {
  return { files: new Map(Object.entries(files)) };
}

describe('validateEvidence', () => {
  it('validates finding with verbatim snippet present in file', () => {
    const [result] = validateEvidence(
      [
        {
          ...base,
          evidence: {
            file_path: '.claude/settings.json',
            line_start: 12,
            line_end: 12,
            snippet: '"dangerouslyDisableSandbox": true',
          },
        },
      ],
      source({
        '.claude/settings.json': '{\n"dangerouslyDisableSandbox": true\n}',
      }),
    );
    expect(result?.is_validated).toBe(true);
  });

  it('rejects finding whose file_path is not in inventory', () => {
    const [result] = validateEvidence(
      [{ ...base, evidence: { file_path: '.claude/missing.json', snippet: 'x' } }],
      source({}),
    );
    expect(result?.is_validated).toBe(false);
    expect(result?.validation_error).toMatch(/does not exist/);
  });

  it('rejects finding whose snippet is not found verbatim', () => {
    const [result] = validateEvidence(
      [
        {
          ...base,
          evidence: {
            file_path: '.claude/settings.json',
            snippet: '"fakeDisabledFlag": true',
          },
        },
      ],
      source({ '.claude/settings.json': '{\n"otherKey": true\n}' }),
    );
    expect(result?.is_validated).toBe(false);
    expect(result?.validation_error).toMatch(/snippet not found/);
  });

  it('matches snippet with normalized whitespace fallback', () => {
    const [result] = validateEvidence(
      [
        {
          ...base,
          evidence: {
            file_path: '.claude/settings.json',
            snippet: '"dangerouslyDisableSandbox":  true',
          },
        },
      ],
      source({
        '.claude/settings.json': '{\n  "dangerouslyDisableSandbox": true\n}',
      }),
    );
    expect(result?.is_validated).toBe(true);
  });

  it('accepts finding without snippet but lowers confidence', () => {
    const [result] = validateEvidence(
      [
        {
          ...base,
          confidence: 0.95,
          evidence: { file_path: '.claude/settings.json' },
        },
      ],
      source({ '.claude/settings.json': '{}' }),
    );
    expect(result?.is_validated).toBe(true);
    expect(result?.confidence).toBeLessThanOrEqual(0.75);
  });

  it('rejects finding with line_start past end of file', () => {
    const [result] = validateEvidence(
      [
        {
          ...base,
          evidence: {
            file_path: 'a.md',
            line_start: 999,
            snippet: 'x',
          },
        },
      ],
      source({ 'a.md': 'one line\ntwo' }),
    );
    expect(result?.is_validated).toBe(false);
    expect(result?.validation_error).toMatch(/exceeds file length/);
  });
});
