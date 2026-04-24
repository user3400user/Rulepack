import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

/**
 * Rubric contract test.
 *
 * Loads every setup in tests/fixtures/rubric/setups/, reads its expected.json,
 * and verifies the fixture is self-consistent. When the real review engine is
 * wired to an API key (not in CI), this file doubles as the TPR measurement
 * harness by calling `runReview()` and comparing its findings to expected.
 *
 * Phase 0-1: schema consistency only (no LLM calls in CI).
 * W5 G-Acc: TPR measurement added behind `RUN_LLM_TESTS=1` env flag.
 */

const FIXTURES_ROOT = resolve(__dirname, '../fixtures/rubric/setups');

interface ExpectedFinding {
  check_id: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  must_appear: boolean;
  evidence_file: string;
}

interface ExpectedShape {
  description: string;
  expected_findings: ExpectedFinding[];
  expected_score_range: [number, number];
  min_findings_total: number;
  max_findings_total: number;
}

function listSetups(): string[] {
  return readdirSync(FIXTURES_ROOT).filter((name) =>
    statSync(join(FIXTURES_ROOT, name)).isDirectory(),
  );
}

function readExpected(setupName: string): ExpectedShape {
  const path = join(FIXTURES_ROOT, setupName, 'expected.json');
  return JSON.parse(readFileSync(path, 'utf-8')) as ExpectedShape;
}

function collectFiles(setupName: string): string[] {
  const root = join(FIXTURES_ROOT, setupName);
  const files: string[] = [];

  function walk(dir: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'expected.json') continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        files.push(relative(root, full));
      }
    }
  }

  walk(root);
  return files;
}

describe('rubric fixtures — self-consistency', () => {
  const setups = listSetups();

  it('has at least 4 fixture setups (Phase 1 minimum)', () => {
    expect(setups.length).toBeGreaterThanOrEqual(4);
  });

  for (const setup of setups) {
    describe(setup, () => {
      const expected = readExpected(setup);
      const files = collectFiles(setup);

      it('has a non-empty description', () => {
        expect(expected.description.length).toBeGreaterThan(10);
      });

      it('has at least one expected finding', () => {
        expect(expected.expected_findings.length).toBeGreaterThan(0);
      });

      it('has a plausible score range', () => {
        const [lo, hi] = expected.expected_score_range;
        expect(lo).toBeGreaterThanOrEqual(0);
        expect(hi).toBeLessThanOrEqual(100);
        expect(lo).toBeLessThan(hi);
      });

      it('references files that actually exist in the fixture', () => {
        for (const f of expected.expected_findings) {
          expect(files, `${setup}: ${f.check_id} expects ${f.evidence_file}`).toContain(
            f.evidence_file,
          );
        }
      });

      it('has unique check_ids among expected findings', () => {
        const ids = expected.expected_findings.map((f) => f.check_id);
        expect(new Set(ids).size).toBe(ids.length);
      });
    });
  }
});

/**
 * Real TPR measurement — only runs when `RUN_LLM_TESTS=1` and ANTHROPIC_API_KEY is set.
 * This is G-Acc gate measurement. Not in CI (cost + rate-limit).
 */
describe.skipIf(process.env.RUN_LLM_TESTS !== '1')('rubric — TPR measurement', () => {
  it.skip('measures TPR across all fixtures (implemented at W5)', () => {
    // W5: load each fixture into a Map, call runReview() with a mock supabase,
    // collect findings, compute TPR, assert >= 0.70.
  });
});
