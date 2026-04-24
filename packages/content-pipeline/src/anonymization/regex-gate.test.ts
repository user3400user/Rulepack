import { describe, it, expect } from 'vitest';
import { regexGate } from './regex-gate';

describe('regexGate', () => {
  it('passes clean snippets', () => {
    const result = regexGate({
      evidenceFile: '.claude/hooks/pre_bash.sh',
      snippet: 'eval "$CMD"',
    });
    expect(result.passed).toBe(true);
  });

  it('rejects snippet containing a GitHub URL', () => {
    const result = regexGate({
      evidenceFile: '.claude/rules/api.md',
      snippet: 'see https://github.com/acme/secret-repo for details',
    });
    expect(result.passed).toBe(false);
    expect(result.reasons).toContain('url_in_snippet');
  });

  it('rejects snippets with email addresses', () => {
    const result = regexGate({
      snippet: 'contact bob@acme-corp.com about this',
    });
    expect(result.passed).toBe(false);
    expect(result.reasons).toContain('email_in_snippet');
  });

  it('rejects API-key-shaped strings', () => {
    const result = regexGate({
      snippet: 'export SECRET_KEY=sk-ant-abcdefghij1234567890',
    });
    expect(result.passed).toBe(false);
    expect(result.reasons).toContain('api_key_shape');
  });

  it('rejects internal hostnames', () => {
    const result = regexGate({
      snippet: 'curl http://kb.internal/api/lookup',
    });
    expect(result.passed).toBe(false);
    expect(result.reasons).toEqual(expect.arrayContaining(['internal_host_in_snippet']));
  });

  it('rejects company-name hints', () => {
    const result = regexGate({
      snippet: 'const svc = new AcmeCorp.PaymentsClient()',
    });
    expect(result.passed).toBe(false);
    expect(result.reasons).toContain('company_string');
  });

  it('scrubs /home/<user> paths', () => {
    const result = regexGate({
      evidenceFile: '/home/bob/project/.claude/settings.json',
      snippet: 'path: /home/bob/tools/agent',
    });
    expect(result.passed).toBe(true);
    expect(result.scrubbed?.evidence_file).toBe('/home/user/project/.claude/settings.json');
    expect(result.scrubbed?.snippet).toBe('path: /home/user/tools/agent');
  });

  it('scrubs /Users/<user> paths', () => {
    const result = regexGate({
      snippet: 'command: /Users/alice/bin/claude',
    });
    expect(result.passed).toBe(true);
    expect(result.scrubbed?.snippet).toBe('command: /home/user/bin/claude');
  });

  it('treats 127.0.0.1 as benign', () => {
    const result = regexGate({ snippet: 'bind 127.0.0.1:3000' });
    expect(result.passed).toBe(true);
  });
});
