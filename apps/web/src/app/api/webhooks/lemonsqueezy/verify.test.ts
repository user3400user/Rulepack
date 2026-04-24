import { describe, it, expect } from 'vitest';
import { createHmac } from 'node:crypto';

/** Inline the signature verifier (mirrors the one in route.ts) to test it in isolation. */
function verifySignature(rawBody: string, headerSignature: string, secret: string): boolean {
  const hmac = createHmac('sha256', secret);
  const digest = hmac.update(rawBody).digest('hex');
  if (digest.length !== headerSignature.length) return false;
  let diff = 0;
  for (let i = 0; i < digest.length; i += 1) {
    diff |= digest.charCodeAt(i) ^ headerSignature.charCodeAt(i);
  }
  return diff === 0;
}

describe('lemonsqueezy webhook signature', () => {
  const SECRET = 'test-secret-key';
  const BODY = JSON.stringify({ meta: { event_name: 'order_created' }, data: { id: '1' } });

  it('accepts a correct signature', () => {
    const digest = createHmac('sha256', SECRET).update(BODY).digest('hex');
    expect(verifySignature(BODY, digest, SECRET)).toBe(true);
  });

  it('rejects a tampered body', () => {
    const digest = createHmac('sha256', SECRET).update(BODY).digest('hex');
    expect(verifySignature('tampered', digest, SECRET)).toBe(false);
  });

  it('rejects an empty signature', () => {
    expect(verifySignature(BODY, '', SECRET)).toBe(false);
  });

  it('rejects wrong secret', () => {
    const digest = createHmac('sha256', 'other-secret').update(BODY).digest('hex');
    expect(verifySignature(BODY, digest, SECRET)).toBe(false);
  });
});
