import { describe, it, expect } from 'vitest';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { loadThresholds } from './thresholds.js';

describe('loadThresholds', () => {
  it('loads and parses the real thresholds.yaml', () => {
    const t = loadThresholds();
    expect(t.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(t.confidence.auto_publish_min).toBeGreaterThan(t.confidence.manual_review_min);
    expect(t.confidence.discard_threshold).toBeLessThanOrEqual(t.confidence.manual_review_min);
    expect(t.confidence.weights.anonymization_pass).toBeGreaterThan(0);
  });

  it('exposes the 6 kill-gates with absolute dates', () => {
    const t = loadThresholds();
    const expected = ['g0_pre_sell', 'g_acc', 'g_pay', 'g1_launch', 'g2_pmf', 'g3_revenue'];
    for (const key of expected) {
      expect(t.gates[key]).toBeDefined();
      expect(t.gates[key]!.deadline).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(['any_of', 'all_of']).toContain(t.gates[key]!.pass_policy);
    }
  });

  it('meta_angle block carries D10 semantics', () => {
    const t = loadThresholds();
    expect(t.meta_angle.enabled_until_paying_customers).toBe(3);
    expect(t.meta_angle.auto_flip_on_trigger).toBe(true);
    expect(t.meta_angle.meta_content_ratio).toBeGreaterThan(0);
    expect(t.meta_angle.meta_content_ratio).toBeLessThan(1);
  });

  it('retention keys cover DSGVO-critical fields', () => {
    const t = loadThresholds();
    expect(t.retention['uploaded_code_days']).toBeGreaterThan(0);
    expect(t.retention['review_artifacts_days']).toBeGreaterThan(0);
    expect(t.retention['anonymous_ip_hash_days']).toBeGreaterThan(0);
  });

  it('rejects YAML missing a required block', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rulepack-thresholds-'));
    const path = join(dir, 'bad.yaml');
    writeFileSync(path, 'version: "0.1.0"\n', 'utf-8');
    expect(() => loadThresholds(path)).toThrow();
  });

  it('path arg bypasses the module-level cache', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rulepack-thresholds-'));
    const a = loadThresholds();
    const path = join(dir, 'override.yaml');
    writeFileSync(
      path,
      `version: "9.9.9"
confidence:
  auto_publish_min: 0.9
  manual_review_min: 0.5
  discard_threshold: 0.5
  force_manual_first_n: 0
  force_manual_until_date: "2030-01-01"
  weights:
    x: 1
findings:
  min_confidence_to_surface: 0.5
  max_total_findings: 10
  min_total_findings: 1
rate_limits: {}
cost_caps: {}
pipeline_health: {}
retention:
  foo: 1
gates:
  t:
    deadline: "2030-01-01"
    pass_policy: "all_of"
meta_angle:
  enabled_until_paying_customers: 0
  meta_content_ratio: 0.5
  auto_flip_on_trigger: false
`,
      'utf-8',
    );
    const b = loadThresholds(path);
    expect(b.version).toBe('9.9.9');
    expect(a.version).not.toBe('9.9.9');
  });
});
