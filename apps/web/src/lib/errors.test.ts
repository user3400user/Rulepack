import { describe, it, expect } from 'vitest';
import { AppError, ErrorCodes, USER_MESSAGES } from './errors';

describe('errors', () => {
  it('AppError carries code + status', () => {
    const err = new AppError(ErrorCodes.REVIEW_RATE_LIMITED, 'ip-scoped', 429);
    expect(err.code).toBe('review_rate_limited');
    expect(err.statusCode).toBe(429);
    expect(err.retryable).toBe(false);
  });

  it('every error code has a user message', () => {
    for (const code of Object.values(ErrorCodes)) {
      expect(USER_MESSAGES[code]).toBeDefined();
      expect(USER_MESSAGES[code].length).toBeGreaterThan(5);
    }
  });

  it('error codes are unique', () => {
    const codes = Object.values(ErrorCodes);
    expect(new Set(codes).size).toBe(codes.length);
  });
});
