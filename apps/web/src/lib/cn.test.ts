import { describe, it, expect } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('merges tailwind classes', () => {
    expect(cn('px-4', 'px-2')).toBe('px-2');
  });

  it('filters falsy values', () => {
    expect(cn('a', false && 'b', null, undefined, 'c')).toBe('a c');
  });

  it('deduplicates conflicting utilities', () => {
    expect(cn('text-sm', 'text-lg')).toBe('text-lg');
  });

  it('handles arrays', () => {
    expect(cn(['a', 'b'], 'c')).toBe('a b c');
  });
});
