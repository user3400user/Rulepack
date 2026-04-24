import { describe, it, expect, vi, beforeEach } from 'vitest';
import { logger } from './logger';

describe('logger', () => {
  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('redacts anthropic keys', () => {
    const spy = vi.mocked(console.info);
    logger.info('user signed up', { raw: 'token=sk-ant-abcdefghij' });
    expect(spy.mock.calls[0]?.[0]).toMatch(/\[REDACTED\]/);
    expect(spy.mock.calls[0]?.[0]).not.toMatch(/sk-ant-abcdefghij/);
  });

  it('redacts bearer tokens in nested objects', () => {
    const spy = vi.mocked(console.info);
    logger.info('req', { headers: { Authorization: 'Bearer secret-token-xyz' } });
    expect(spy.mock.calls[0]?.[0]).toMatch(/\[REDACTED\]/);
  });

  it('serializes level, message, timestamp as JSON', () => {
    const spy = vi.mocked(console.warn);
    logger.warn('something off', { count: 3 });
    const line = spy.mock.calls[0]?.[0] as string;
    const parsed = JSON.parse(line);
    expect(parsed.level).toBe('warn');
    expect(parsed.message).toBe('something off');
    expect(parsed.count).toBe(3);
    expect(parsed.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});
